import { randomUUID } from 'crypto'
import { describe, it, expect, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'

describe('Beta-3 Movement Creation - API Code', () => {
  let movementData

  beforeEach(async () => {
    movementData = beta3.generateBaseMovementData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  describe('Problem Responses', () => {
    it(
      'should reject creating a movement when apiCode is sent in the body' +
        ' @allure.label.tag:DWTC-246',
      async () => {
        await addAllureLink('/DWTC-246', 'DWTC-246', 'jira')
        movementData.apiCode = globalThis.testConfig.apiCode

        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
            movementData
          )

        expect(response.statusCode).toBe(400)
        expect(response.headers['content-type']).toContain(
          'application/problem+json'
        )
        expect(response.headers['x-request-id']).toEqual(expect.any(String))
        expect(response.json).toEqual({
          type: beta3.badRequestType,
          title: 'Bad Request',
          detail: '1 validation error occurred',
          instance: '/beta-3/movements',
          requestId: response.headers['x-request-id'],
          errors: [
            {
              message: 'must NOT have additional properties',
              pointer: '/apiCode',
              errorType: 'NotAllowed'
            }
          ]
        })
      }
    )

    it(
      'should reject creating a movement when the x-api-code header is missing' +
        ' @allure.label.tag:DWTC-246',
      async () => {
        await addAllureLink('/DWTC-246', 'DWTC-246', 'jira')

        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
            movementData,
            null
          )

        expect(response.statusCode).toBe(401)
        expect(response.headers['content-type']).toContain(
          'application/problem+json'
        )
        expect(response.headers['x-request-id']).toEqual(expect.any(String))
        expect(response.json).toEqual({
          type: beta3.unauthorizedType,
          title: 'Unauthorized',
          detail: 'The x-api-code header is required',
          instance: '/beta-3/movements',
          requestId: response.headers['x-request-id']
        })
      }
    )

    it(
      'should reject creating a movement when the API code is not recognised' +
        ' @allure.label.tag:DWTC-246',
      async () => {
        await addAllureLink('/DWTC-246', 'DWTC-246', 'jira')

        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
            movementData,
            randomUUID()
          )

        expect(response.statusCode).toBe(401)
        expect(response.headers['content-type']).toContain(
          'application/problem+json'
        )
        expect(response.headers['x-request-id']).toEqual(expect.any(String))
        expect(response.json).toEqual({
          type: beta3.unauthorizedType,
          title: 'Unauthorized',
          detail: 'The x-api-code header does not contain a valid API code',
          instance: '/beta-3/movements',
          requestId: response.headers['x-request-id']
        })
      }
    )
  })
})
