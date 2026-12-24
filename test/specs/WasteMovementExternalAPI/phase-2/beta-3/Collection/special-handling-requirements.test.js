import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import {
  expectCollectionCreated,
  expectCollectionRejected
} from '~/test/support/helpers/beta-3/collection.js'

describe('Beta-3 Collection Creation - Special handling requirements', () => {
  let collectionData

  beforeEach(async () => {
    collectionData = beta3.generateBaseCollectionData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  async function createMovement() {
    const createResponse =
      await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
        beta3.generateBaseMovementData()
      )
    expectMovementCreated(createResponse)
    return createResponse.json.data.movementId
  }

  describe('Successful Creation', () => {
    it('should create a collection when special handling requirements are given @allure.label.tag:DWTC-212', async () => {
      await addAllureLink('/DWTC-212', 'DWTC-212', 'jira')

      const movementId = await createMovement()

      collectionData.specialHandlingRequirements =
        beta3.specialHandlingRequirements

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a collection when special handling requirements are longer than 5000 characters @allure.label.tag:DWTC-212', async () => {
      await addAllureLink('/DWTC-212', 'DWTC-212', 'jira')
      collectionData.specialHandlingRequirements = 'A'.repeat(5001)

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: 'must NOT have more than 5000 characters',
          pointer: '/specialHandlingRequirements',
          errorType: 'OutOfRange'
        }
      ])
    })
  })
})
