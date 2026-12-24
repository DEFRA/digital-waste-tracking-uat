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

describe('Beta-3 Receipt Creation - Physical Details', () => {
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
    it('should create a receipt when a valid physical form, containers and weight are declared @allure.label.tag:DWTC-237 @allure.label.tag:DWTC-273', async () => {
      await addAllureLink('/DWTC-237', 'DWTC-237', 'jira')
      await addAllureLink('/DWTC-273', 'DWTC-273', 'jira')
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptCreated(response, deliveryId)
    })

    it('should create a receipt when the waste is loose and no containers are used @allure.label.tag:DWTC-237', async () => {
      await addAllureLink('/DWTC-237', 'DWTC-237', 'jira')
      receiptData.physicalDetails.containerType = 'LOO'
      receiptData.physicalDetails.containerCount = 0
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
    it('should reject a receipt when a loose container type is declared with more than 0 containers @allure.label.tag:DWTC-237', async () => {
      await addAllureLink('/DWTC-237', 'DWTC-237', 'jira')
      receiptData.physicalDetails.containerType = 'LOO'
      receiptData.physicalDetails.containerCount = 1
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: 'must be equal to constant',
          pointer: '/physicalDetails/containerCount',
          errorType: 'InvalidValue'
        }
      ])
    })

    // Required fields removed for required-field error assertions
    it('should reject a receipt when physical details are missing all required fields @allure.label.tag:DWTC-237', async () => {
      await addAllureLink('/DWTC-237', 'DWTC-237', 'jira')
      const physicalDetails = beta3.physicalDetails()
      delete physicalDetails.form
      delete physicalDetails.containerType
      delete physicalDetails.containerCount
      delete physicalDetails.totalWeight
      receiptData.physicalDetails = physicalDetails
      const deliveryId = await createDeliveryForReceipt()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithDeliveryId(
          deliveryId,
          receiptData
        )

      expectReceiptRejected(response, deliveryId, [
        {
          message: "'form' is required",
          pointer: '/physicalDetails/form',
          errorType: 'NotProvided'
        },
        {
          message: "'containerType' is required",
          pointer: '/physicalDetails/containerType',
          errorType: 'NotProvided'
        },
        {
          message: "'containerCount' is required",
          pointer: '/physicalDetails/containerCount',
          errorType: 'NotProvided'
        },
        {
          message: "'totalWeight' is required",
          pointer: '/physicalDetails/totalWeight',
          errorType: 'NotProvided'
        }
      ])
    })
  })
})
