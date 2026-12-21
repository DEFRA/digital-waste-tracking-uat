import { expect } from '@jest/globals'
import { beta3 } from '../../test-data-manager.js'

/**
 * Asserts that a beta-3 receipt was recorded.
 * @param {Object} response - API response
 * @param {string} [deliveryId] - Expected delivery ID. Without a delivery, the API issues an undocumented receipt ID.
 */
export function expectReceiptCreated(response, deliveryId) {
  expect(response.statusCode).toBe(201)
  expect(response.json).toEqual({
    data:
      deliveryId === undefined
        ? {
            undocumentedReceiptId: expect.stringMatching(
              /^[0-9]{2}[A-Z0-9]{6,7}$/
            )
          }
        : { deliveryId },
    validation: {
      warnings: []
    }
  })
}

/**
 * Asserts that a beta-3 receipt was rejected.
 * Pass the errors array as the second argument for POST /beta-3/receipts.
 * Pass the delivery ID, then the errors array, for POST /beta-3/deliveries/{deliveryId}/receipt.
 * @param {Object} response - API response
 * @param {string|Array<{message: string, pointer: string, errorType: string}>} deliveryIdOrErrors - Delivery ID, or the expected errors when there is no delivery ID
 * @param {Array<{message: string, pointer: string, errorType: string}>} [errors] - Expected problem errors, in any order
 */
export function expectReceiptRejected(response, deliveryIdOrErrors, errors) {
  const deliveryId = Array.isArray(deliveryIdOrErrors)
    ? undefined
    : deliveryIdOrErrors
  const expectedErrors = Array.isArray(deliveryIdOrErrors)
    ? deliveryIdOrErrors
    : errors

  expect(response.statusCode).toBe(400)
  expect(response.headers['content-type']).toContain('application/problem+json')
  expect(response.headers['x-request-id']).toEqual(expect.any(String))
  expect(response.json).toEqual({
    type: beta3.badRequestType,
    title: 'Bad Request',
    detail: validationErrorDetail(expectedErrors),
    instance: deliveryId
      ? `/beta-3/deliveries/${deliveryId}/receipt`
      : '/beta-3/receipts',
    requestId: response.headers['x-request-id'],
    errors: expect.arrayContaining(expectedErrors)
  })
  expect(response.json.errors).toHaveLength(expectedErrors.length)
}

/**
 * @param {Array} errors
 * @returns {string}
 */
function validationErrorDetail(errors) {
  const count = errors.length
  return `${count} validation error${count === 1 ? '' : 's'} occurred`
}
