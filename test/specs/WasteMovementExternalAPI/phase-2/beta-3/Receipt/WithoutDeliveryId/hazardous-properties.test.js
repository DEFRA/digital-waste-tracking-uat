import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import {
  expectReceiptCreated,
  expectReceiptRejected
} from '~/test/support/helpers/beta-3/receipt.js'

describe('Beta-3 Receipt Without Delivery ID - Hazardous properties', () => {
  let receiptData

  beforeEach(async () => {
    receiptData = beta3.generateBaseReceiptWithoutDeliveryIdData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  describe('Successful Creation', () => {
    it('should create a receipt without a delivery ID when the waste is declared as not having hazardous properties @allure.label.tag:DWTC-243', async () => {
      await addAllureLink('/DWTC-243', 'DWTC-243', 'jira')

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptCreated(response)
    })

    it('should create a receipt without a delivery ID when the waste is declared with recognised hazardous properties and a component @allure.label.tag:DWTC-243 @allure.label.tag:DWTC-266', async () => {
      await addAllureLink('/DWTC-243', 'DWTC-243', 'jira')
      await addAllureLink('/DWTC-266', 'DWTC-266', 'jira')
      receiptData.wasteItems[0].classification = beta3.hazardousClassification()
      receiptData.consignmentNote = beta3.consignmentNote()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptCreated(response)
    })

    it('should create a receipt without a delivery ID when more than one hazardous component is declared @allure.label.tag:DWTC-266', async () => {
      await addAllureLink('/DWTC-266', 'DWTC-266', 'jira')
      receiptData.wasteItems[0].classification.hazardous = {
        ...beta3.hazardousPresent(),
        components: [
          beta3.hazardousComponentWithAmount(),
          beta3.hazardousComponentWithThreshold()
        ]
      }
      receiptData.consignmentNote = beta3.consignmentNote()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptCreated(response)
    })

    it('should create a receipt without a delivery ID when hazardous components are declared as not applicable @allure.label.tag:DWTC-266', async () => {
      await addAllureLink('/DWTC-266', 'DWTC-266', 'jira')
      receiptData.wasteItems[0].classification.hazardous =
        beta3.hazardousComponentsNotApplicable()
      receiptData.consignmentNote = beta3.consignmentNote()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptCreated(response)
    })
  })

  describe('Problem Responses', () => {
    // Required fields removed for required-field error assertions
    it('should reject a receipt without a delivery ID when hazardous properties are missing all required fields @allure.label.tag:DWTC-243 @allure.label.tag:DWTC-266', async () => {
      await addAllureLink('/DWTC-243', 'DWTC-243', 'jira')
      await addAllureLink('/DWTC-266', 'DWTC-266', 'jira')
      const hazardous = beta3.hazardousPresent()
      delete hazardous.codes
      delete hazardous.componentsSource
      delete hazardous.isComponentsNotApplicable
      delete hazardous.components
      receiptData.wasteItems[0].classification.hazardous = hazardous
      receiptData.consignmentNote = beta3.consignmentNote()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptRejected(response, [
        {
          message: "Required when 'isPresent' is true",
          pointer: '/wasteItems/0/classification/hazardous/codes',
          errorType: 'NotProvided'
        },
        {
          message: "Required when 'isPresent' is true",
          pointer: '/wasteItems/0/classification/hazardous/componentsSource',
          errorType: 'NotProvided'
        },
        {
          message: "Required when 'isPresent' is true",
          pointer:
            '/wasteItems/0/classification/hazardous/isComponentsNotApplicable',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a receipt without a delivery ID when hazardous details are given for waste declared as not hazardous @allure.label.tag:DWTC-243 @allure.label.tag:DWTC-266', async () => {
      await addAllureLink('/DWTC-243', 'DWTC-243', 'jira')
      await addAllureLink('/DWTC-266', 'DWTC-266', 'jira')
      const present = beta3.hazardousPresent()
      receiptData.wasteItems[0].classification.hazardous = {
        ...beta3.hazardousNotPresent(),
        codes: present.codes,
        componentsSource: present.componentsSource,
        isComponentsNotApplicable: present.isComponentsNotApplicable,
        components: present.components
      }

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptRejected(response, [
        {
          message: "Not allowed unless 'isPresent' is true",
          pointer: '/wasteItems/0/classification/hazardous/codes',
          errorType: 'NotAllowed'
        },
        {
          message: "Not allowed unless 'isPresent' is true",
          pointer: '/wasteItems/0/classification/hazardous/componentsSource',
          errorType: 'NotAllowed'
        },
        {
          message: "Not allowed unless 'isPresent' is true",
          pointer:
            '/wasteItems/0/classification/hazardous/isComponentsNotApplicable',
          errorType: 'NotAllowed'
        },
        {
          message: "Not allowed unless 'isPresent' is true",
          pointer: '/wasteItems/0/classification/hazardous/components',
          errorType: 'NotAllowed'
        }
      ])
    })

    it('should reject a receipt without a delivery ID when hazardous components are given although declared not applicable @allure.label.tag:DWTC-266', async () => {
      await addAllureLink('/DWTC-266', 'DWTC-266', 'jira')
      receiptData.wasteItems[0].classification.hazardous = {
        ...beta3.hazardousComponentsNotApplicable(),
        components: [beta3.hazardousComponentWithAmount()]
      }
      receiptData.consignmentNote = beta3.consignmentNote()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createReceiptWithoutDeliveryId(
          receiptData
        )

      expectReceiptRejected(response, [
        {
          message: "Not allowed when 'isComponentsNotApplicable' is true",
          pointer: '/wasteItems/0/classification/hazardous/components',
          errorType: 'NotAllowed'
        }
      ])
    })
  })
})
