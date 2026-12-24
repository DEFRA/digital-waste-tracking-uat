import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import {
  expectCollectionCreated,
  expectCollectionRejected
} from '~/test/support/helpers/beta-3/collection.js'

describe('Beta-3 Collection Creation - Collection site', () => {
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
    it('should create a collection when a valid actual collection date and time, address and contact details are given @allure.label.tag:DWTC-239', async () => {
      await addAllureLink('/DWTC-239', 'DWTC-239', 'jira')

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
    // Required fields removed for required-field error assertions
    it('should reject a collection when collection details are missing all required fields @allure.label.tag:DWTC-239', async () => {
      await addAllureLink('/DWTC-239', 'DWTC-239', 'jira')
      delete collectionData.collectionDateTime
      const collectionSite = beta3.collectionSite()
      delete collectionSite.address
      delete collectionSite.contactDetails
      collectionData.collectionSite = collectionSite

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "'collectionDateTime' is required",
          pointer: '/collectionDateTime',
          errorType: 'NotProvided'
        },
        {
          message: "'address' is required",
          pointer: '/collectionSite/address',
          errorType: 'NotProvided'
        },
        {
          message: "'contactDetails' is required",
          pointer: '/collectionSite/contactDetails',
          errorType: 'NotProvided'
        }
      ])
    })
  })
})
