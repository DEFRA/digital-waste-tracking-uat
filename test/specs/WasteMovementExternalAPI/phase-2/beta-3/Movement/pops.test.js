import { describe, it, beforeEach } from '@jest/globals'
import { beta3 } from '~/test/support/test-data-manager.js'
import { authenticateAndSetToken } from '~/test/support/helpers/auth.js'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import {
  expectMovementCreated,
  expectMovementRejected
} from '~/test/support/helpers/beta-3/movement.js'

describe('Beta-3 Movement Creation - Persistent organic pollutants', () => {
  let movementData

  beforeEach(async () => {
    movementData = beta3.generateBaseMovementData()
    await authenticateAndSetToken(
      globalThis.testConfig.cognitoClientId,
      globalThis.testConfig.cognitoClientSecret
    )
  })

  describe('Successful Creation', () => {
    it('should create a movement when the waste is declared as not containing POPs @allure.label.tag:DWTC-223', async () => {
      await addAllureLink('/DWTC-223', 'DWTC-223', 'jira')

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })

    it('should create a movement when a POP is declared with an amount and source @allure.label.tag:DWTC-223', async () => {
      await addAllureLink('/DWTC-223', 'DWTC-223', 'jira')
      movementData.wasteItems[0].classification.pops = beta3.popsPresent()

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })

    it('should create a movement when more than one POP is declared @allure.label.tag:DWTC-223', async () => {
      await addAllureLink('/DWTC-223', 'DWTC-223', 'jira')
      movementData.wasteItems[0].classification.pops = {
        ...beta3.popsPresent(),
        components: [
          beta3.popComponentWithAmount(),
          beta3.popComponentWithThreshold()
        ]
      }

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementCreated(response)
    })
  })

  describe('Problem Responses', () => {
    // Required fields removed for required-field error assertions
    it('should reject a movement when POPs are missing all required fields @allure.label.tag:DWTC-223', async () => {
      await addAllureLink('/DWTC-223', 'DWTC-223', 'jira')
      const pops = beta3.popsPresent()
      delete pops.componentsSource
      delete pops.components
      movementData.wasteItems[0].classification.pops = pops

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: "Required when 'isPresent' is true",
          pointer: '/wasteItems/0/classification/pops/componentsSource',
          errorType: 'NotProvided'
        },
        {
          message: "Required when 'isPresent' is true",
          pointer: '/wasteItems/0/classification/pops/components',
          errorType: 'NotProvided'
        }
      ])
    })

    it('should reject a movement when POP details are given for waste declared as not containing POPs @allure.label.tag:DWTC-223', async () => {
      await addAllureLink('/DWTC-223', 'DWTC-223', 'jira')
      movementData.wasteItems[0].classification.pops = {
        ...beta3.popsNotPresent(),
        componentsSource: beta3.popsPresent().componentsSource,
        components: beta3.popsPresent().components
      }

      const response =
        await globalThis.apis.wasteMovementExternalAPI.beta3.createMovement(
          movementData
        )

      expectMovementRejected(response, [
        {
          message: "Not allowed unless 'isPresent' is true",
          pointer: '/wasteItems/0/classification/pops/componentsSource',
          errorType: 'NotAllowed'
        },
        {
          message: "Not allowed unless 'isPresent' is true",
          pointer: '/wasteItems/0/classification/pops/components',
          errorType: 'NotAllowed'
        }
      ])
    })
  })
})
