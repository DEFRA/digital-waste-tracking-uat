import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import { expectCollectionCreated } from '~/test/support/helpers/beta-3/collection.js'
import {
  expectDeliveryCreated,
  expectDeliveryRejected
} from '~/test/support/helpers/beta-3/delivery.js'

describe('Beta-3 Delivery Creation - Supporting references', () => {
  let deliveryData

  beforeEach(async () => {
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  async function createMovementWithCollection() {
    const createResponse =
      await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
        beta3.generateBaseMovementData()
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

  describe('Successful Creation', () => {
    it('should create a delivery when more than one supporting reference is provided @allure.label.tag:DWTC-215', async () => {
      await addAllureLink('/DWTC-215', 'DWTC-215', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      deliveryData.supportingReferences = beta3.supportingReferences()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryCreated(response, [movementId])
    })

    it('should create a delivery when no supporting references are provided @allure.label.tag:DWTC-215', async () => {
      await addAllureLink('/DWTC-215', 'DWTC-215', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryCreated(response, [movementId])
    })
  })

  describe('Problem Responses', () => {
    it('should reject a supporting reference when the label and reference are not both given @allure.label.tag:DWTC-215', async () => {
      await addAllureLink('/DWTC-215', 'DWTC-215', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      const supportingReference = beta3.supportingReference()
      delete supportingReference.label
      deliveryData.supportingReferences = [supportingReference]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "'label' is required",
          pointer: '/supportingReferences/0/label',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a supporting reference when the reference is longer than 255 characters @allure.label.tag:DWTC-215', async () => {
      await addAllureLink('/DWTC-215', 'DWTC-215', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      const supportingReference = beta3.supportingReference()
      supportingReference.reference = 'A'.repeat(256)
      deliveryData.supportingReferences = [supportingReference]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: 'must NOT have more than 255 characters',
          pointer: '/supportingReferences/0/reference',
          errorType: 'OutOfRange'
        }
      ])
    })

    it('should reject a delivery when supporting references are an empty list @allure.label.tag:DWTC-215', async () => {
      await addAllureLink('/DWTC-215', 'DWTC-215', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      deliveryData.supportingReferences = []

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: 'must NOT have fewer than 1 items',
          pointer: '/supportingReferences',
          errorType: 'OutOfRange'
        }
      ])
    })

    it('should reject a supporting reference when the label is not recognised @allure.label.tag:DWTC-215', async () => {
      await addAllureLink('/DWTC-215', 'DWTC-215', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      const supportingReference = beta3.supportingReference()
      supportingReference.label = 'Purchase order'
      deliveryData.supportingReferences = [supportingReference]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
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
