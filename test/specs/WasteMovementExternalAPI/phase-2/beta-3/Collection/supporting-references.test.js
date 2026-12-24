import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import {
  expectCollectionCreated,
  expectCollectionRejected
} from '~/test/support/helpers/beta-3/collection.js'

describe('Beta-3 Collection Creation - Supporting references', () => {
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
    it('should create a collection when more than one supporting reference is provided @allure.label.tag:DWTC-214', async () => {
      await addAllureLink('/DWTC-214', 'DWTC-214', 'jira')

      const movementId = await createMovement()

      collectionData.supportingReferences = beta3.supportingReferences()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a supporting reference when the label and reference are not both given @allure.label.tag:DWTC-214', async () => {
      await addAllureLink('/DWTC-214', 'DWTC-214', 'jira')
      const supportingReference = beta3.supportingReference()
      delete supportingReference.label
      collectionData.supportingReferences = [supportingReference]

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "'label' is required",
          pointer: '/supportingReferences/0/label',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a supporting reference when the reference is longer than 255 characters @allure.label.tag:DWTC-214', async () => {
      await addAllureLink('/DWTC-214', 'DWTC-214', 'jira')
      const supportingReference = beta3.supportingReference()
      supportingReference.reference = 'A'.repeat(256)
      collectionData.supportingReferences = [supportingReference]

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: 'must NOT have more than 255 characters',
          pointer: '/supportingReferences/0/reference',
          errorType: 'OutOfRange'
        }
      ])
    })

    it('should reject a collection when supporting references are an empty list @allure.label.tag:DWTC-214', async () => {
      await addAllureLink('/DWTC-214', 'DWTC-214', 'jira')
      collectionData.supportingReferences = []

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: 'must NOT have fewer than 1 items',
          pointer: '/supportingReferences',
          errorType: 'OutOfRange'
        }
      ])
    })

    it('should reject a supporting reference when the label is not recognised @allure.label.tag:DWTC-214', async () => {
      await addAllureLink('/DWTC-214', 'DWTC-214', 'jira')
      const supportingReference = beta3.supportingReference()
      supportingReference.label = 'Purchase order'
      collectionData.supportingReferences = [supportingReference]

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message:
            "must be one of: 'WEIGHBRIDGE_NUMBER', 'PO_NUMBER', 'JOB_NUMBER', 'INVOICE_NUMBER', 'WASTE_TICKET_NUMBER', 'OTHER'",
          pointer: '/supportingReferences/0/label',
          errorType: 'InvalidValue'
        }
      ])
    })
  })
})
