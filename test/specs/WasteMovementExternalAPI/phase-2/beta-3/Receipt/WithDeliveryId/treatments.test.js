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

describe('Beta-3 Receipt Creation - Treatments', () => {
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
    it('should create a receipt when a treatment with a valid disposal or recovery code and weight is declared @allure.label.tag:DWTC-238', async () => {
      await addAllureLink('/DWTC-238', 'DWTC-238', 'jira')
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptCreated(response, deliveryId)
    })

    it('should create a receipt when more than one treatment is declared @allure.label.tag:DWTC-238', async () => {
      await addAllureLink('/DWTC-238', 'DWTC-238', 'jira')
      receiptData.treatments = [beta3.treatment(), beta3.secondTreatment()]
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
    it('should reject a receipt when no treatment is declared @allure.label.tag:DWTC-238', async () => {
      await addAllureLink('/DWTC-238', 'DWTC-238', 'jira')
      delete receiptData.treatments
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: "'treatments' is required",
          pointer: '/treatments',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a receipt when treatments are an empty list @allure.label.tag:DWTC-238', async () => {
      await addAllureLink('/DWTC-238', 'DWTC-238', 'jira')
      receiptData.treatments = []
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: 'must NOT have fewer than 1 items',
          pointer: '/treatments',
          errorType: 'OutOfRange'
        }
      ])
    })

    it('should reject a receipt when any one of several treatments has missing details @allure.label.tag:DWTC-238', async () => {
      await addAllureLink('/DWTC-238', 'DWTC-238', 'jira')
      const invalidTreatment = beta3.secondTreatment()
      delete invalidTreatment.weight
      receiptData.treatments = [beta3.treatment(), invalidTreatment]
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: "'weight' is required",
          pointer: '/treatments/1/weight',
          errorType: 'NotProvided'
        }
      ])
    })

    // Required fields removed for required-field error assertions
    it('should reject a receipt when a treatment is missing all required fields @allure.label.tag:DWTC-238', async () => {
      await addAllureLink('/DWTC-238', 'DWTC-238', 'jira')
      const treatment = beta3.treatment()
      delete treatment.disposalOrRecoveryCode
      treatment.weight = {}
      receiptData.treatments = [treatment]
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: "'disposalOrRecoveryCode' is required",
          pointer: '/treatments/0/disposalOrRecoveryCode',
          errorType: 'NotProvided'
        },
        {
          message: "'amount' is required",
          pointer: '/treatments/0/weight/amount',
          errorType: 'NotProvided'
        },
        {
          message: "'unit' is required",
          pointer: '/treatments/0/weight/unit',
          errorType: 'NotProvided'
        },
        {
          message: "'isEstimate' is required",
          pointer: '/treatments/0/weight/isEstimate',
          errorType: 'NotProvided'
        }
      ])
    })
  })
})
