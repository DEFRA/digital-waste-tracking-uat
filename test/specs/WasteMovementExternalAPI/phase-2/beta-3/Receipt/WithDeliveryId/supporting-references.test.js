import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import { expectCollectionCreated } from '~/test/support/helpers/beta-3/collection.js'
import { expectDeliveryCreated } from '~/test/support/helpers/beta-3/delivery.js'
import {
  expectReceiptCreated,
  expectReceiptRejected
} from '~/test/support/helpers/beta-3/receipt.js'

describe('Beta-3 Receipt Creation - Supporting references', () => {
  let receiptData

  beforeEach(async () => {
    receiptData = beta3.generateBaseReceiptData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  async function createDeliveryForReceipt() {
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

    const deliveryResponse =
      await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
        beta3.generateBaseDeliveryData([movementId])
      )
    expectDeliveryCreated(deliveryResponse, [movementId])
    return deliveryResponse.json.data.deliveries[0].deliveryId
  }

  describe('Successful Creation', () => {
    it('should create a receipt when more than one supporting reference is provided @allure.label.tag:DWTC-216', async () => {
      await addAllureLink('/DWTC-216', 'DWTC-216', 'jira')
      receiptData.supportingReferences = beta3.supportingReferences()
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptCreated(response, deliveryId)
    })

    it('should create a receipt when no supporting references are provided @allure.label.tag:DWTC-216', async () => {
      await addAllureLink('/DWTC-216', 'DWTC-216', 'jira')
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptCreated(response, deliveryId)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a supporting reference when the label and reference are not both given @allure.label.tag:DWTC-216', async () => {
      await addAllureLink('/DWTC-216', 'DWTC-216', 'jira')
      const supportingReference = beta3.supportingReference()
      delete supportingReference.label
      receiptData.supportingReferences = [supportingReference]
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: "'label' is required",
          pointer: '/supportingReferences/0/label',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a supporting reference when the reference is longer than 255 characters @allure.label.tag:DWTC-216', async () => {
      await addAllureLink('/DWTC-216', 'DWTC-216', 'jira')
      const supportingReference = beta3.supportingReference()
      supportingReference.reference = 'A'.repeat(256)
      receiptData.supportingReferences = [supportingReference]
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: 'must NOT have more than 255 characters',
          pointer: '/supportingReferences/0/reference',
          errorType: 'OutOfRange'
        }
      ])
    })

    it('should reject a receipt when supporting references are an empty list @allure.label.tag:DWTC-216', async () => {
      await addAllureLink('/DWTC-216', 'DWTC-216', 'jira')
      receiptData.supportingReferences = []
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: 'must NOT have fewer than 1 items',
          pointer: '/supportingReferences',
          errorType: 'OutOfRange'
        }
      ])
    })

    it('should reject a supporting reference when the label is not recognised @allure.label.tag:DWTC-216', async () => {
      await addAllureLink('/DWTC-216', 'DWTC-216', 'jira')
      const supportingReference = beta3.supportingReference()
      supportingReference.label = 'Purchase order'
      receiptData.supportingReferences = [supportingReference]
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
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
