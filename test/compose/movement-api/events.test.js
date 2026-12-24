import { expectRecordCreated } from '../../support/helpers/beta-3/meta.js'
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import { randomUUID } from 'node:crypto'
import { BaseAPI } from '../../apis/base-api.js'
import { beta3 } from '../../support/test-data/beta-3.js'
import { addAllureLink } from '../../support/helpers/allure-api-logger.js'

const other = { 'x-dwt-organisation-id': randomUUID() }
const reason = { 'x-reason': '%"Duplicate entry"' }
const port = Number(process.env.MOVEMENT_API_PORT || 3007)
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error('Invalid Movement API port')
const api = new BaseAPI('http://127.0.0.1:' + port + '/beta-3')
beforeAll(() => {
  globalThis.testConfig = {
    jiraBaseUrl: 'https://eaflood.atlassian.net/browse',
    redactSensitiveAllureHeaders: true
  }
  // Disposable shared-compose fixture, scoped to loopback.
  api.defaultHeaders = {
    Authorization:
      'Basic ' +
      Buffer.from('waste-movement-external-api:local-external-api').toString(
        'base64'
      ),
    'x-dwt-organisation-id': randomUUID(),
    'x-dwt-client-id': 'local-uat',
    'x-dwt-client-name': 'UAT'
  }
})
afterAll(() => api.close())

async function check(request, status = 200) {
  const { statusCode, json } = await request
  expect(statusCode).toBe(status)
  return json
}
const get = (path, headers, status) => check(api.get(path, headers), status)
const cancel = (path, status = 204, headers = reason) =>
  check(api.delete(path, headers, status === 204), status)
async function post(path, body, status = 201) {
  const response = await api.post(path, JSON.stringify(body))
  if (status !== 201) return check(response, status)
  const key = createdIdField(path)
  expectRecordCreated(response, {
    [key]: expect.stringMatching(/^[0-9]{2}[A-Z0-9]{6,7}$/)
  })
  const { createdAt } = response.json.meta
  expect(new Date(createdAt).toISOString()).toBe(createdAt)
  return response.json
}

function createdIdField(path) {
  if (path === '/receipts') return 'undocumentedReceiptId'
  if (path === '/movements' || path.endsWith('/collection')) return 'movementId'
  if (
    path === '/deliveries' ||
    path.endsWith('/haz-delivery') ||
    path.endsWith('/receipt')
  )
    return 'deliveryId'
  throw new Error('Unexpected POST route ' + path)
}

async function movement(note) {
  const body = beta3.generateBaseMovementData()
  if (note) {
    body.wasteItems[0].classification = beta3.hazardousClassification()
    body.consignmentNote = note
  }
  const response = await post('/movements', body)
  const id = response.data.movementId
  return { id, path: '/movements/' + id, body, meta: response.meta }
}
function hazardousBody() {
  const { carrier, deliveryDateTime, deliverySite } =
    beta3.generateBaseDeliveryData([])
  return { carrier, deliveryDateTime, deliverySite }
}
async function delivery(ids) {
  const body = beta3.generateBaseDeliveryData(ids)
  const response = await post('/deliveries', body)
  const id = response.data.deliveryId
  return { id, path: '/deliveries/' + id, body, meta: response.meta }
}

function scenario(key, title, run) {
  it(title + ' @allure.label.tag:' + key, async () => {
    if (key.startsWith('DWTC')) await addAllureLink('/' + key, key, 'jira')
    await run()
  })
}

describe('Beta-3 Movement API through shared Compose', () => {
  scenario(
    'DWTC-357',
    'correct a collection, reject invalid changes and allow replacement after cancellation',
    async () => {
      const m = await movement()
      const path = m.path + '/collection'
      const body = beta3.generateBaseCollectionData()
      const first = await post(path, body)
      expect(first.data.movementId).toBe(m.id)
      expect(await get(path)).toEqual({ data: body, meta: first.meta })
      await get(path, other, 404)
      const correction = {
        ...body,
        specialHandlingRequirements: 'Keep upright'
      }
      await check(api.put(path, JSON.stringify(correction)), 400)
      await cancel(path, 400, {})
      expect(await get(path)).toEqual({ data: body, meta: first.meta })
      const updated = await check(
        api.put(path, JSON.stringify(correction), reason)
      )
      expect(updated.data).toEqual({ movementId: m.id })
      expect(updated.meta).toMatchObject({
        revision: 2,
        createdAt: first.meta.createdAt
      })
      expect(Date.parse(updated.meta.updatedAt)).toBeGreaterThan(
        Date.parse(first.meta.updatedAt)
      )
      expect(await get(path)).toEqual({ data: correction, meta: updated.meta })
      await cancel(path)
      await get(path, {}, 404)
      await check(api.put(path, JSON.stringify(body), reason), 404)
      await cancel(path, 404)
      expect((await post(path, body)).data.movementId).toBe(m.id)
    }
  )

  for (const note of [
    beta3.consignmentNote(),
    beta3.consignmentNoteWithReason()
  ]) {
    scenario(
      'DWTC-449',
      'restrict cross-organisation movement details and retain ' +
        Object.keys(note)[0],
      async () => {
        const { id, body, path } = await movement(note)
        const info = '/info/movement-details/' + id
        const expected = {
          movementId: id,
          collectionDateTime: body.collectionDateTime,
          wasteItems: body.wasteItems,
          consignmentNote: note,
          deliveries: [],
          cancelledCollections: [],
          cancelledReceipts: [],
          isCancelled: false
        }
        expect(await get(info, other)).toEqual({ data: expected })
        await cancel(path)
        expect(await get(info, other)).toEqual({
          data: { ...expected, isCancelled: true }
        })
      }
    )
  }
  scenario(
    'DWTC-449',
    'distinguish malformed and unknown movement IDs',
    async () => {
      await get('/info/movement-details/25HRA', {}, 400)
      await get('/info/movement-details/' + beta3.unknownResourceId, {}, 404)
    }
  )

  scenario(
    'DWTC-451',
    'return a grouped delivery to its recorder and protect other organisations',
    async () => {
      const a = await movement()
      const b = await movement()
      const d = await delivery([a.id, b.id])
      await get(d.path, other, 404)
      await cancel(d.path, 404, { ...other, ...reason })
      expect(await get(d.path)).toEqual({
        data: { ...d.body, deliveryId: d.id, wasteType: 'NON_HAZARDOUS' },
        meta: d.meta
      })
      const info = await get('/info/movement-details/' + a.id, other)
      expect(info.data.deliveries).toEqual([
        {
          deliveryId: d.id,
          wasteType: 'NON_HAZARDOUS',
          movementCount: 1,
          deliveryDateTime: d.body.deliveryDateTime
        }
      ])
      await cancel(d.path)
      await get(d.path, {}, 410)
      await cancel(d.path, 410)
    }
  )
  scenario(
    'DWTC-452',
    'reject mixed loads and incorrect routes, protect a hazardous delivery on retry',
    async () => {
      const plain = await movement()
      const haz = await movement(beta3.consignmentNote())
      await post(
        '/deliveries',
        beta3.generateBaseDeliveryData([plain.id, haz.id]),
        400
      )
      const body = hazardousBody()
      await post(plain.path + '/haz-delivery', body, 400)
      const path = haz.path + '/haz-delivery'
      const first = await post(path, body)
      expect(first.data.deliveryId).toBe(haz.id)
      const read = '/deliveries/' + haz.id
      const original = await get(read)
      expect(original).toEqual({
        data: {
          ...body,
          deliveryId: haz.id,
          movementIds: [haz.id],
          wasteType: 'HAZARDOUS'
        },
        meta: first.meta
      })
      expect(await post(path, body)).toEqual(first)
      await post(
        path,
        { ...body, deliveryDateTime: new Date().toISOString() },
        409
      )
      await cancel(read, 409)
      expect(await get(read)).toEqual(original)
    }
  )

  scenario(
    'DWTC-436',
    'preserve linked events after movement cancellation and allow fresh records',
    async () => {
      const m = await movement()
      const path = m.path + '/collection'
      const collection = beta3.generateBaseCollectionData()
      await post(path, collection)
      const d = await delivery([m.id])
      const saved = await get(d.path)
      const original = await get(path)
      await cancel(m.path)
      await get(m.path, {}, 410)
      await cancel(m.path, 410)
      await check(api.put(m.path, JSON.stringify(m.body), reason), 410)
      expect(await get(path)).toEqual(original)
      await cancel(path)
      expect(await get(d.path)).toEqual(saved)
      expect(created(await post(path, collection), 'movementId')).toBe(m.id)
      const next = await delivery([m.id])
      expect(next.id).not.toBe(d.id)
    }
  )
  scenario(
    'DWTC-436',
    'AC5 records a hazardous delivery against a cancelled hazardous movement',
    async () => {
      const m = await movement(beta3.consignmentNoteWithReason())
      await cancel(m.path)
      const result = await post(m.path + '/haz-delivery', hazardousBody())
      expect(result.data.deliveryId).toBe(m.id)
      expect((await get('/deliveries/' + m.id)).data).toMatchObject({
        deliveryId: m.id,
        wasteType: 'HAZARDOUS',
        movementIds: [m.id]
      })
      await get(m.path, {}, 410)
    }
  )

  scenario(
    'DWTC-436',
    'cancel a delivery without losing its receipt and re-record the cancelled receipt',
    async () => {
      const m = await movement()
      const d = await delivery([m.id])
      const path = d.path + '/receipt'
      const body = beta3.generateBaseReceiptData()
      const first = await post(path, body)
      expect(first.data.deliveryId).toBe(d.id)
      await correct(path, body, first)
      const recorded = await get(path)
      await cancel(d.path)
      await get(d.path, {}, 410)
      expect(await get(path)).toEqual(recorded)
      await cancel(path)
      await get(path, {}, 404)
      await cancel(path, 404)
      await check(api.put(path, JSON.stringify(body), reason), 404)
      expect((await post(path, body)).data.deliveryId).toBe(d.id)
    }
  )
  scenario(
    'PR-57',
    'return matching IDs and metadata when correcting movements and undocumented receipts',
    async () => {
      const m = await movement()
      await correct(m.path, m.body, {
        data: { movementId: m.id },
        meta: m.meta
      })
      const body = beta3.generateBaseReceiptWithoutDeliveryIdData()
      const first = await post('/receipts', body)
      const id = first.data.undocumentedReceiptId
      await get('/deliveries/' + id, {}, 404)
      await correct('/receipts/' + id, body, first)
    }
  )
})

async function correct(path, body, first) {
  expect((await get(path)).meta).toEqual(first.meta)
  const key = body.receiptDateTime ? 'receiptDateTime' : 'collectionDateTime'
  const change = {
    ...body,
    [key]: new Date(Date.now() - 3600000).toISOString()
  }
  const updated = await check(api.put(path, JSON.stringify(change), reason))
  expect(updated.data).toEqual(first.data)
  expect(updated.meta).toMatchObject({
    revision: 2,
    createdAt: first.meta.createdAt
  })
  expect(Date.parse(updated.meta.updatedAt)).toBeGreaterThan(
    Date.parse(first.meta.updatedAt)
  )
  const read = await get(path)
  expect(read.meta).toEqual(updated.meta)
  expect(read.data[key]).toBe(change[key])
}
