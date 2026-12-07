import { describe, it, expect, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'

describe('Beta-3 Authentication @Authentication', () => {
  let movementData

  beforeEach(() => {
    movementData = beta3.generateBaseMovementData()
  })

  // 401 is returned by the API Gateway authorizer, not the waste-movement API.
  describe('Invalid Authentication', () => {
    it(
      'should reject creating a beta-3 movement with an invalid authentication token' +
        ' @Authentication',
      async () => {
        globalThis.apis.wasteMovementExternalAPI.setAuthToken(
          'invalid-token-12345'
        )

        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
            movementData
          )

        expect(response.statusCode).toBe(401)
      }
    )

    it(
      'should reject creating a beta-3 movement when the authentication token is missing' +
        ' @Authentication',
      async () => {
        globalThis.apis.wasteMovementExternalAPI.setAuthToken(undefined)

        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
            movementData
          )

        expect(response.statusCode).toBe(401)
      }
    )
  })
})
