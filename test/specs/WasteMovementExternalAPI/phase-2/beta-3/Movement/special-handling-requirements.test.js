import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import {
  expectMovementCreated,
  expectMovementRejected
} from '~/test/support/helpers/beta-3/movement.js'

describe('Beta-3 Movement Creation - Special handling requirements', () => {
  let movementData

  beforeEach(async () => {
    movementData = beta3.generateBaseMovementData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  describe('Successful Creation', () => {
    it('should create a movement when special handling requirements are given @allure.label.tag:DWTC-157', async () => {
      await addAllureLink('/DWTC-157', 'DWTC-157', 'jira')
      movementData.specialHandlingRequirements =
        beta3.specialHandlingRequirements

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a movement when special handling requirements are longer than 5000 characters @allure.label.tag:DWTC-157', async () => {
      await addAllureLink('/DWTC-157', 'DWTC-157', 'jira')
      movementData.specialHandlingRequirements = 'A'.repeat(5001)

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: 'must NOT have more than 5000 characters',
          pointer: '/specialHandlingRequirements',
          errorType: 'OutOfRange'
        }
      ])
    })
  })
})
