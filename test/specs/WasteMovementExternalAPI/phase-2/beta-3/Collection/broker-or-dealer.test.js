import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import { expectMovementCreated } from '~/test/support/helpers/beta-3/movement.js'
import {
  expectCollectionCreated,
  expectCollectionRejected
} from '~/test/support/helpers/beta-3/collection.js'

describe('Beta-3 Collection Creation - Broker or dealer', () => {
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
    it('should create a collection when no broker or dealer details are submitted @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })

    it('should create a collection when broker or dealer involvement is declared as false @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')

      const movementId = await createMovement()

      collectionData.brokerOrDealer = { isPresent: false }

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })

    it('should create a collection when more than one broker or dealer is declared @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')

      const movementId = await createMovement()

      const broker = beta3.brokerOrDealer()
      broker.address = beta3.brokerOrDealerAddress()
      collectionData.brokerOrDealer = {
        isPresent: true,
        items: [broker, beta3.secondBrokerOrDealer()]
      }

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })

    it('should create a collection when a broker or dealer gives a reason instead of a registration number @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')

      const movementId = await createMovement()

      const broker = beta3.brokerOrDealer()
      delete broker.registrationNumber
      broker.reasonForNoRegistrationNumber = beta3.reasonForNoRegistrationNumber
      collectionData.brokerOrDealer = { isPresent: true, items: [broker] }

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionCreated(response, movementId)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a broker or dealer when the organisation name is missing @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')
      const broker = beta3.brokerOrDealer()
      delete broker.organisationName
      collectionData.brokerOrDealer = { isPresent: true, items: [broker] }

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "'organisationName' is required",
          pointer: '/brokerOrDealer/items/0/organisationName',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a broker or dealer when neither a registration number nor a reason is given @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')
      const broker = beta3.brokerOrDealer()
      delete broker.registrationNumber
      collectionData.brokerOrDealer = { isPresent: true, items: [broker] }

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "Required when 'registrationNumber' is not provided",
          pointer: '/brokerOrDealer/items/0/reasonForNoRegistrationNumber',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a broker or dealer when both a registration number and a reason are given @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')
      const broker = beta3.brokerOrDealer()
      broker.reasonForNoRegistrationNumber = beta3.reasonForNoRegistrationNumber
      collectionData.brokerOrDealer = { isPresent: true, items: [broker] }

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "Not allowed when 'registrationNumber' is provided",
          pointer: '/brokerOrDealer/items/0/reasonForNoRegistrationNumber',
          errorType: 'NotAllowed'
        }
      ])
    })

    it('should reject a broker or dealer when neither an email address nor a phone number is given @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')
      const broker = beta3.brokerOrDealer()
      broker.contactDetails = {}
      collectionData.brokerOrDealer = { isPresent: true, items: [broker] }

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "Required when 'emailAddress' is not provided",
          pointer: '/brokerOrDealer/items/0/contactDetails/phoneNumber',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a collection when a broker or dealer is declared as involved but no details are given @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')
      collectionData.brokerOrDealer = { isPresent: true }

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "Required when 'isPresent' is true",
          pointer: '/brokerOrDealer/items',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a collection when broker or dealer details are given but involvement is false @allure.label.tag:DWTC-211', async () => {
      await addAllureLink('/DWTC-211', 'DWTC-211', 'jira')
      collectionData.brokerOrDealer = {
        isPresent: false,
        items: [beta3.brokerOrDealer()]
      }

      const movementId = await createMovement()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createCollection(
          movementId,
          collectionData
        )

      expectCollectionRejected(response, movementId, [
        {
          message: "Not allowed when 'isPresent' is false or absent",
          pointer: '/brokerOrDealer/items',
          errorType: 'NotAllowed'
        }
      ])
    })
  })
})
