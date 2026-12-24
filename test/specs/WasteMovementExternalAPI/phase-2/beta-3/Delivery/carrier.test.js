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

describe('Beta-3 Delivery Creation - Carrier', () => {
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
    it('should create a delivery when a carrier with valid details is declared @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryCreated(response, [movementId])
    })

    it('should create a delivery when a carrier gives a reason instead of a registration number @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      delete deliveryData.carrier.registrationNumber
      deliveryData.carrier.reasonForNoRegistrationNumber =
        beta3.reasonForNoCarrierRegistrationNumber

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryCreated(response, [movementId])
    })

    it('should create a delivery when a carrier transports by other means with a description @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      deliveryData.carrier.meansOfTransport = beta3.meansOfTransportOther
      delete deliveryData.carrier.vehicleRegistration
      deliveryData.carrier.otherMeansOfTransport = beta3.otherMeansOfTransport

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryCreated(response, [movementId])
    })
  })

  describe('Problem Responses', () => {
    it('should reject a delivery when more than one carrier is declared @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      deliveryData.carrier = [beta3.carrier(), beta3.secondIntendedCarrier()]

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: 'must be object',
          pointer: '/carrier',
          errorType: 'InvalidType'
        }
      ])
    })

    it('should reject a delivery when no carrier is declared @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      delete deliveryData.carrier

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "'carrier' is required",
          pointer: '/carrier',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a carrier when the organisation name is missing @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      delete deliveryData.carrier.organisationName

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "'organisationName' is required",
          pointer: '/carrier/organisationName',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a carrier when the means of transport is missing @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      delete deliveryData.carrier.meansOfTransport
      delete deliveryData.carrier.vehicleRegistration

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "'meansOfTransport' is required",
          pointer: '/carrier/meansOfTransport',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a carrier when neither a registration number nor a reason is given @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      delete deliveryData.carrier.registrationNumber

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "Required when 'registrationNumber' is not provided",
          pointer: '/carrier/reasonForNoRegistrationNumber',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a carrier when both a registration number and a reason are given @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      deliveryData.carrier.reasonForNoRegistrationNumber =
        beta3.reasonForNoCarrierRegistrationNumber

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "Not allowed when 'registrationNumber' is provided",
          pointer: '/carrier/reasonForNoRegistrationNumber',
          errorType: 'NotAllowed'
        }
      ])
    })

    it('should reject a carrier transporting by road without a vehicle registration @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      delete deliveryData.carrier.vehicleRegistration

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "Required when 'meansOfTransport' is 'ROAD'",
          pointer: '/carrier/vehicleRegistration',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a carrier transporting by other means without a description @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      deliveryData.carrier.meansOfTransport = beta3.meansOfTransportOther
      delete deliveryData.carrier.vehicleRegistration

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "Required when 'meansOfTransport' is 'OTHER'",
          pointer: '/carrier/otherMeansOfTransport',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a carrier when neither an email address nor a phone number is given @allure.label.tag:DWTC-158', async () => {
      await addAllureLink('/DWTC-158', 'DWTC-158', 'jira')
      const movementId = await createMovementWithCollection()
      deliveryData = beta3.generateBaseDeliveryData([movementId])
      deliveryData.carrier.contactDetails = {}

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createDelivery(
          deliveryData
        )

      expectDeliveryRejected(response, [
        {
          message: "Required when 'emailAddress' is not provided",
          pointer: '/carrier/contactDetails/phoneNumber',
          errorType: 'NotProvided'
        }
      ])
    })
  })
})
