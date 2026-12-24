import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import {
  expectCollectionCreated,
  expectCollectionRejected
} from '~/test/support/helpers/beta-3/collection.js'

describe('Beta-3 Collection Creation - Duty of care confirmation', () => {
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
    it('should create a collection when a carrier confirms duty of care @allure.label.tag:DWTC-232', async () => {
      await addAllureLink('/DWTC-232', 'DWTC-232', 'jira')

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })

    it('should create a collection when duty of care is declared as false @allure.label.tag:DWTC-232', async () => {
      await addAllureLink('/DWTC-232', 'DWTC-232', 'jira')
      collectionData.isDutyOfCareConfirmed = false

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a collection when duty of care confirmation is missing @allure.label.tag:DWTC-232', async () => {
      await addAllureLink('/DWTC-232', 'DWTC-232', 'jira')
      delete collectionData.isDutyOfCareConfirmed

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "'isDutyOfCareConfirmed' is required",
          pointer: '/isDutyOfCareConfirmed',
          errorType: 'NotProvided'
        }
      ])
    })
  })
})
