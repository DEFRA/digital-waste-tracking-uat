import { describe, it, beforeEach, expect } from '@jest/globals'
import { nieaReceiverPermits } from '~/test/support/test-data/niea-receiver-permits.js'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import {
  expectReceiptCreated,
  expectReceiptRejected
} from '~/test/support/helpers/beta-3/receipt.js'

describe('Beta-3 Receipt Without Delivery ID - Receiver', () => {
  let receiptData

  beforeEach(async () => {
    receiptData = beta3.generateBaseReceiptWithoutDeliveryIdData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  describe('NIEA combined WML and LN permits', () => {
    beforeEach(async () => {
      await addAllureLink('/DWTC-342', 'DWTC-342', 'jira')
    })

    it.each(nieaReceiverPermits.valid)(
      'accepts %s (%s) @allure.label.tag:DWTC-342',
      async (_label, permit) => {
        receiptData.receiver.authorisationNumber = permit
        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
            receiptData
          )
        expectReceiptCreated(response)
      }
    )

    it.each(nieaReceiverPermits.invalid)(
      'rejects %s (%s) @allure.label.tag:DWTC-342',
      async (_label, permit) => {
        receiptData.receiver.authorisationNumber = permit
        const response =
          await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
            receiptData
          )
        expectReceiptRejected(response, [
          {
            pointer: '/receiver/authorisationNumber',
            errorType: 'InvalidFormat',
            message: expect.any(String)
          }
        ])
      }
    )
  })

  describe('Successful Creation', () => {
    it('should create a receipt without a delivery ID when a receiver with valid details is declared @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptCreated(response)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a receipt without a delivery ID when more than one receiver is declared @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')
      receiptData.receiver = [
        beta3.intendedReceiver(),
        beta3.secondIntendedReceiver()
      ]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptRejected(response, [
        {
          message: 'must be object',
          pointer: '/receiver',
          errorType: 'InvalidType'
        }
      ])
    })

    it('should reject a receipt without a delivery ID when no receiver is declared @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')
      delete receiptData.receiver

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptRejected(response, [
        {
          message: "'receiver' is required",
          pointer: '/receiver',
          errorType: 'NotProvided'
        }
      ])
    })

    // Optional-only payload so required-field error assertions can be rewritten.
    it('should reject a receipt without a delivery ID when a receiver is missing all required fields @allure.label.tag:DWTC-233', async () => {
      await addAllureLink('/DWTC-233', 'DWTC-233', 'jira')
      receiptData.receiver = {
        receiptAddress: {
          fullAddress: beta3.intendedReceiverReceiptAddress().fullAddress
        }
      }

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptRejected(response, [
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
