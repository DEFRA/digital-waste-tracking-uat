import { expect } from '@jest/globals'
import { beta3 } from '../../test-data-manager.js'
import { expectRecordCreated } from './meta.js'

/**
 * Assert one fresh delivery ID for the non-hazardous group.
 * @param {Object} response - API response
 * @param {string[]} movementIds - Submitted movement IDs
 * @returns {string} ID to use for the linked receipt
 */
export function expectDeliveryCreated(response, movementIds) {
  expectRecordCreated(response, {
    deliveryId: expect.stringMatching(/^[0-9]{2}[A-Z0-9]{6,7}$/)
  })
  const { deliveryId } = response.json.data
  expect(movementIds).not.toContain(deliveryId)
  return deliveryId
}

/**
 * Asserts that POST /beta-3/deliveries rejected the payload with validation errors.
 * @param {Object} response - API response
 * @param {Array<{message: string, pointer: string, errorType: string}>} errors - Expected problem errors, in any order
 */
export function expectDeliveryRejected(response, errors) {
  expect(response.statusCode).toBe(400)
  expect(response.headers['content-type']).toContain('application/problem+json')
  expect(response.headers['x-request-id']).toEqual(expect.any(String))
  expect(response.json).toEqual({
    type: beta3.badRequestType,
    title: 'Bad Request',
    detail: validationErrorDetail(errors),
    instance: '/beta-3/deliveries',
    requestId: response.headers['x-request-id'],
    errors: expect.arrayContaining(errors)
  })
  expect(response.json.errors).toHaveLength(errors.length)
}

/**
 * @param {Array} errors
 * @returns {string}
 */
function validationErrorDetail(errors) {
  const count = errors.length
  return `${count} validation error${count === 1 ? '' : 's'} occurred`
}

/**
 * Asserts that POST /beta-3/deliveries rejected unrecognised movement IDs.
 * @param {Object} response - API response
 * @param {string[]} unrecognisedMovementIds - Movement IDs that were not found
 */
export function expectDeliveryMovementIdsNotRecognised(
  response,
  unrecognisedMovementIds
) {
  expectDeliveryProblem(
    response,
    'Movement ID(s) not recognised: ' + unrecognisedMovementIds.join(', ')
  )
}

/**
 * Check that the problem names only the hazardous movements in the load.
 * @param {Object} response - API response
 * @param {string[]} hazardousIds - Hazardous movement IDs in the request
 */
export function expectHazardousMovementsRejected(response, hazardousIds) {
  expectDeliveryProblem(
    response,
    'Hazardous Movement(s) must be delivered individually: ' +
      hazardousIds.join(', ')
  )
}

function expectDeliveryProblem(response, detail) {
  expect(response.statusCode).toBe(400)
  expect(response.headers['content-type']).toContain('application/problem+json')
  expect(response.headers['x-request-id']).toEqual(expect.any(String))
  expect(response.json).toEqual({
    type: beta3.badRequestType,
    title: 'Bad Request',
    detail,
    instance: '/beta-3/deliveries',
    requestId: response.headers['x-request-id']
  })
}
