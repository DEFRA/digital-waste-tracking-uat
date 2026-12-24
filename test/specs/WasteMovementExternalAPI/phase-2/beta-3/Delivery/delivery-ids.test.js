import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import { expectCollectionCreated } from '~/test/support/helpers/beta-3/collection.js'
import {
  expectDeliveryCreated,
  expectHazardousMovementsRejected,
  expectDeliveryMovementIdsNotRecognised
} from '~/test/support/helpers/beta-3/delivery.js'

describe('Beta-3 Delivery Creation - Delivery IDs', () => {
  beforeEach(async () => {
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  /**
   * Creates a movement, records its collection, and returns the movement ID.
   * @param {Object} [movementData] - Movement payload. Defaults to a non-hazardous base.
   * @returns {Promise<string>}
   */
  async function createCollectedMovement(
    movementData = beta3.generateBaseMovementData()
  ) {
    const createResponse =
      await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
        movementData
      )
    expectMovementCreated(createResponse)
    const movementId = createResponse.json.data.movementId

    const collectionResponse =
      await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
        movementId,
        beta3.generateBaseCollectionData()
      )
    expectCollectionCreated(collectionResponse, movementId)

    return movementId
  }

  /**
   * Creates a hazardous movement with a consignment note, then collects it.
   * @returns {Promise<string>}
   */
  async function createCollectedHazardousMovement() {
    const movementData = beta3.generateBaseMovementData()
    movementData.wasteItems[0].classification = beta3.hazardousClassification()
    movementData.consignmentNote = beta3.consignmentNote()
    return createCollectedMovement(movementData)
  }

  describe('Successful Creation', () => {
    it('should create one delivery ID when more than one non-hazardous movement is submitted @allure.label.tag:DWTC-248', async () => {
      await addAllureLink('/DWTC-248', 'DWTC-248', 'jira')
      const firstMovementId = await createCollectedMovement()
      const secondMovementId = await createCollectedMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          beta3.generateBaseDeliveryData([firstMovementId, secondMovementId])
        )

      expectDeliveryCreated(response, [firstMovementId, secondMovementId])
    })
  })

  describe('Problem Responses', () => {
    it.each([1, 2])(
      'rejects a non-hazardous delivery request containing %i hazardous movement(s) @allure.label.tag:DWTC-452',
      async (count) => {
        await addAllureLink('/DWTC-452', 'DWTC-452', 'jira')
        const ids = []
        for (let i = 0; i < count; i++) {
          ids.push(await createCollectedHazardousMovement())
        }
        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
            beta3.generateBaseDeliveryData(ids)
          )
        expectHazardousMovementsRejected(response, ids)
      }
    )

    it('rejects mixed loads and identifies only the hazardous movement @allure.label.tag:DWTC-452', async () => {
      await addAllureLink('/DWTC-452', 'DWTC-452', 'jira')
      const plain = await createCollectedMovement()
      const hazardous = await createCollectedHazardousMovement()
      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          beta3.generateBaseDeliveryData([plain, hazardous])
        )
      expectHazardousMovementsRejected(response, [hazardous])
    })

    it('should reject a delivery when a movement ID is not recognised @allure.label.tag:DWTC-248', async () => {
      await addAllureLink('/DWTC-248', 'DWTC-248', 'jira')

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          beta3.generateBaseDeliveryData([beta3.unknownResourceId])
        )

      expectDeliveryMovementIdsNotRecognised(response, [
        beta3.unknownResourceId
      ])
    })
  })
})
