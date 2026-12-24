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

describe('Beta-3 Receipt Creation - Receiver', () => {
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
    it('should create a receipt when a receiver with valid details is declared @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')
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
    it('should reject a receipt when more than one receiver is declared @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')
      receiptData.receiver = [
        beta3.intendedReceiver(),
        beta3.secondIntendedReceiver()
      ]
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: 'must be object',
          pointer: '/receiver',
          errorType: 'InvalidType'
        }
      ])
    })

    it('should reject a receipt when no receiver is declared @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')
      delete receiptData.receiver
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: "'receiver' is required",
          pointer: '/receiver',
          errorType: 'NotProvided'
        }
      ])
    })

    // Optional-only payload so required-field error assertions can be rewritten.
    it('should reject a receipt when a receiver is missing all required fields @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')
      receiptData.receiver = {
        receiptAddress: {
          fullAddress: beta3.intendedReceiverReceiptAddress().fullAddress
        }
      }
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: "'siteName' is required",
          pointer: '/receiver/siteName',
          errorType: 'NotProvided'
        },
        {
          message: "'authorisationNumber' is required",
          pointer: '/receiver/authorisationNumber',
          errorType: 'NotProvided'
        },
        {
          message: "'contactDetails' is required",
          pointer: '/receiver/contactDetails',
          errorType: 'NotProvided'
        },
        {
          message: "'postcode' is required",
          pointer: '/receiver/receiptAddress/postcode',
          errorType: 'NotProvided'
        }
      ])
    })
  })
})
