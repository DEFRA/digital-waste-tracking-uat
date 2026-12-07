import { beforeEach, describe, expect, it } from '@jest/globals'
import { beta2 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-2/movement.js'
import { expectCollectionCreated } from '~/test/support/helpers/beta-2/collection.js'
import { expectDeliveryCreated } from '~/test/support/helpers/beta-2/delivery.js'
import { expectReceiptCreated } from '~/test/support/helpers/beta-2/receipt.js'

function expectResponseHeaders(response, mediaType) {
  expect(response.headers['content-type']?.split(';')[0]).toBe(mediaType)
  expect(response.headers['x-request-id']).toEqual(expect.stringMatching(/\S/))
}

// DWTC-354 expects both versions to use the same POST request and response contracts.
describe('DWTC-354 beta-3 POST routes', () => {
  beforeEach(async () => {
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
    await addAllureLink('/DWTC-354', 'DWTC-354', 'jira')
  })

  it.each(['beta2', 'beta3'])(
    'should record a movement through to linked receipt using %s @allure.label.tag:DWTC-354',
    async (version) => {
      const api = globalThis.apis.wasteMovementExternalAPI[version]

      const movement = await api.createMovement(
        beta2.generateBaseMovementData()
      )
      expectMovementCreated(movement)
      expectResponseHeaders(movement, 'application/json')
      if (version === 'beta3') {
        expect(movement.headers.deprecation).toBeUndefined()
      }
      const { movementId } = movement.json.data
      expect(movementId).toMatch(/\S/)

      const collection = await api.createCollection(
        movementId,
        beta2.generateBaseCollectionData()
      )
      expectCollectionCreated(collection)
      expectResponseHeaders(collection, 'application/json')

      const delivery = await api.createDelivery(
        beta2.generateBaseDeliveryData([movementId])
      )
      expectDeliveryCreated(delivery, [movementId])
      expectResponseHeaders(delivery, 'application/json')
      const [{ deliveryId }] = delivery.json.data.deliveries
      expect(deliveryId).toMatch(/\S/)

      const receipt = await api.createReceiptWithDeliveryId(
        deliveryId,
        beta2.generateBaseReceiptData()
      )
      expectReceiptCreated(receipt, deliveryId)
      expectResponseHeaders(receipt, 'application/json')
    }
  )

  it.each(['beta2', 'beta3'])(
    'should record an independent receipt using %s @allure.label.tag:DWTC-354',
    async (version) => {
      const response = await globalThis.apis.wasteMovementExternalAPI[
        version
      ].createReceiptWithoutDeliveryId(
        beta2.generateBaseReceiptWithoutDeliveryIdData()
      )
      expectReceiptCreated(response)
      expectResponseHeaders(response, 'application/json')
      expect(response.json.data.deliveryId).toMatch(/\S/)
    }
  )

  // DWTC-354 AC3 remains open. Re-enable once the team agrees when beta-2 is deprecated.
  it.skip('should mark beta-2 movement responses as deprecated @allure.label.tag:DWTC-354', async () => {
    const response =
      await globalThis.apis.wasteMovementExternalAPI.beta2.createMovement(
        beta2.generateBaseMovementData()
      )

    expectMovementCreated(response)
    expectResponseHeaders(response, 'application/json')
    expect(response.headers.deprecation).toBe('true')
  })

  it('should require the beta-3 API code header @allure.label.tag:DWTC-354', async () => {
    const response =
      await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
        beta2.generateBaseMovementData(),
        null
      )

    expect(response.statusCode).toBe(401)
    expectResponseHeaders(response, 'application/problem+json')
    expect(response.json).toEqual({
      type: beta2.unauthorizedType,
      title: 'Unauthorized',
      detail: 'The x-api-code header is required',
      instance: '/beta-3/movements',
      requestId: response.headers['x-request-id']
    })
  })
})
