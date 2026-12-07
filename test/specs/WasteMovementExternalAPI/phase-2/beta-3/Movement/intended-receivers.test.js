import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import {
  expectMovementCreated,
  expectMovementRejected
} from '~/test/support/helpers/beta-3/movement.js'

describe('Beta-3 Movement Creation - Intended receivers', () => {
  let movementData

  beforeEach(async () => {
    movementData = beta3.generateBaseMovementData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  describe('Successful Creation', () => {
    it('should create a movement when an intended receiver with valid details is declared @allure.label.tag:DWTC-198', async () => {
      await addAllureLink('/DWTC-198', 'DWTC-198', 'jira')

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })

    it('should create a movement when more than one intended receiver is declared @allure.label.tag:DWTC-198', async () => {
      await addAllureLink('/DWTC-198', 'DWTC-198', 'jira')
      const receiver = beta3.intendedReceiver()
      receiver.receiptAddress = beta3.intendedReceiverReceiptAddress()
      movementData.intendedReceivers = [
        receiver,
        beta3.secondIntendedReceiver()
      ]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a movement when no intended receiver is declared @allure.label.tag:DWTC-198', async () => {
      await addAllureLink('/DWTC-198', 'DWTC-198', 'jira')
      delete movementData.intendedReceivers

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: "'intendedReceivers' is required",
          pointer: '/intendedReceivers',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a movement when any one of several intended receivers has missing details @allure.label.tag:DWTC-198', async () => {
      await addAllureLink('/DWTC-198', 'DWTC-198', 'jira')
      const invalidReceiver = beta3.secondIntendedReceiver()
      delete invalidReceiver.siteName
      movementData.intendedReceivers = [
        beta3.intendedReceiver(),
        invalidReceiver
      ]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: "'siteName' is required",
          pointer: '/intendedReceivers/1/siteName',
          errorType: 'NotProvided'
        }
      ])
    })

    // Optional-only payload so required-field error assertions can be rewritten.
    it('should reject a movement when an intended receiver is missing all required fields @allure.label.tag:DWTC-198', async () => {
      await addAllureLink('/DWTC-198', 'DWTC-198', 'jira')
      movementData.intendedReceivers = [
        {
          receiptAddress: {
            fullAddress: beta3.intendedReceiverReceiptAddress().fullAddress
          }
        }
      ]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: "'siteName' is required",
          pointer: '/intendedReceivers/0/siteName',
          errorType: 'NotProvided'
        },
        {
          message: "'authorisationNumber' is required",
          pointer: '/intendedReceivers/0/authorisationNumber',
          errorType: 'NotProvided'
        },
        {
          message: "'contactDetails' is required",
          pointer: '/intendedReceivers/0/contactDetails',
          errorType: 'NotProvided'
        },
        {
          message: "'postcode' is required",
          pointer: '/intendedReceivers/0/receiptAddress/postcode',
          errorType: 'NotProvided'
        }
      ])
    })
  })
})
