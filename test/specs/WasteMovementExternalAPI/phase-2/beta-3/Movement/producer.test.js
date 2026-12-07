import { describe, it, beforeEach, expect } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import {
  expectMovementCreated,
  expectMovementRejected
} from '~/test/support/helpers/beta-3/movement.js'

describe('Beta-3 Movement Creation - Producer', () => {
  let movementData

  beforeEach(async () => {
    movementData = beta3.generateBaseMovementData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  describe('Successful Creation', () => {
    it('should create a movement when a Household producer declares only the waste source @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
      expect(response.headers.deprecation).toBeUndefined()
    })

    it('should create a movement when a Commercial producer is declared @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducerWithOptionalValues()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })

    it('should create a movement when a Commercial producer gives a reason instead of an authorisation number @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducer()
      delete movementData.producer.authorisationNumber
      movementData.producer.reasonForNoAuthorisationNumber =
        beta3.reasonForNoAuthorisationNumber

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })

    it('should create a movement when a Municipal producer omits the SIC code @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.municipalProducer()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })
  })

  describe('Problem Responses', () => {
    it('should reject a Commercial producer when the organisation name is missing @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducer()
      delete movementData.producer.organisationName

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: 'must be equal to constant',
          pointer: '/producer/wasteSource',
          errorType: 'InvalidValue'
        },
        {
          message: "must be one of: 'wasteSource'",
          pointer: '/producer',
          errorType: 'InvalidValue'
        },
        {
          message: 'property name must be valid',
          pointer: '/producer',
          errorType: 'NotAllowed'
        },
        {
          message: "'organisationName' is required",
          pointer: '/producer/organisationName',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a Commercial producer when the SIC code is missing @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducer()
      delete movementData.producer.sicCode

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: 'must be equal to constant',
          pointer: '/producer/wasteSource',
          errorType: 'InvalidValue'
        },
        {
          message: "must be one of: 'wasteSource'",
          pointer: '/producer',
          errorType: 'InvalidValue'
        },
        {
          message: 'property name must be valid',
          pointer: '/producer',
          errorType: 'NotAllowed'
        },
        {
          message: "'sicCode' is required",
          pointer: '/producer/sicCode',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a Commercial producer when the address is missing @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducer()
      delete movementData.producer.address

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: 'must be equal to constant',
          pointer: '/producer/wasteSource',
          errorType: 'InvalidValue'
        },
        {
          message: "must be one of: 'wasteSource'",
          pointer: '/producer',
          errorType: 'InvalidValue'
        },
        {
          message: 'property name must be valid',
          pointer: '/producer',
          errorType: 'NotAllowed'
        },
        {
          message: "'address' is required",
          pointer: '/producer/address',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a Commercial producer when neither an authorisation number nor a reason is given @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducer()
      delete movementData.producer.authorisationNumber

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: 'must be equal to constant',
          pointer: '/producer/wasteSource',
          errorType: 'InvalidValue'
        },
        {
          message: "must be one of: 'wasteSource'",
          pointer: '/producer',
          errorType: 'InvalidValue'
        },
        {
          message: 'property name must be valid',
          pointer: '/producer',
          errorType: 'NotAllowed'
        },
        {
          message: "Required when 'authorisationNumber' is not provided",
          pointer: '/producer/reasonForNoAuthorisationNumber',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a Commercial producer when both an authorisation number and a reason are given @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducer()
      movementData.producer.reasonForNoAuthorisationNumber =
        beta3.reasonForNoAuthorisationNumber

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: 'must be equal to constant',
          pointer: '/producer/wasteSource',
          errorType: 'InvalidValue'
        },
        {
          message: "must be one of: 'wasteSource'",
          pointer: '/producer',
          errorType: 'InvalidValue'
        },
        {
          message: 'property name must be valid',
          pointer: '/producer',
          errorType: 'NotAllowed'
        },
        {
          message: "Not allowed when 'authorisationNumber' is provided",
          pointer: '/producer/reasonForNoAuthorisationNumber',
          errorType: 'NotAllowed'
        }
      ])
    })

    it('should reject a Commercial producer when neither an email address nor a phone number is given @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducer()
      movementData.producer.contactDetails = {}

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: 'must be equal to constant',
          pointer: '/producer/wasteSource',
          errorType: 'InvalidValue'
        },
        {
          message: "must be one of: 'wasteSource'",
          pointer: '/producer',
          errorType: 'InvalidValue'
        },
        {
          message: 'property name must be valid',
          pointer: '/producer',
          errorType: 'NotAllowed'
        },
        {
          message: "Required when 'emailAddress' is not provided",
          pointer: '/producer/contactDetails/phoneNumber',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a Household producer when organisation, address, SIC code, authorisation number or contact details are supplied @allure.label.tag:DWTC-192', async () => {
      await addAllureLink('/DWTC-192', 'DWTC-192', 'jira')
      movementData.producer = beta3.commercialProducerWithOptionalValues()
      movementData.producer.wasteSource = 'HOUSEHOLD'
      delete movementData.producer.contactDetails.phoneNumber

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: "must be one of: 'wasteSource'",
          pointer: '/producer',
          errorType: 'InvalidValue'
        },
        {
          message: 'property name must be valid',
          pointer: '/producer',
          errorType: 'NotAllowed'
        },
        {
          message: 'must be equal to constant',
          pointer: '/producer/wasteSource',
          errorType: 'InvalidValue'
        }
      ])
    })
  })
})
