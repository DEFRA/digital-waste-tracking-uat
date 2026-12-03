import { expect } from '@jest/globals'
import { beta2 } from '../../test-data-manager.js'

/**
 * Asserts that POST /beta-2/movements created a movement.
 * @param {Object} response - API response
 */
export function expectMovementCreated(response) {
  expect(response.statusCode).toBe(201)
  expect(response.json).toEqual({
    data: {
      movementId: expect.any(String)
    },
    validation: {
      warnings: []
    }
  })
}

/**
 * Asserts that POST /beta-2/movements rejected the payload.
 * @param {Object} response - API response
 * @param {Array<{message: string, pointer: string, errorType: string}>} errors - Expected problem errors, in any order
 */
export function expectMovementRejected(response, errors) {
  expect(response.statusCode).toBe(400)
  expect(response.headers['content-type']).toContain('application/problem+json')
  expect(response.headers['x-request-id']).toEqual(expect.any(String))
  expect(response.json).toEqual({
    type: beta2.badRequestType,
    title: 'Bad Request',
    detail: validationErrorDetail(errors),
    instance: '/beta-2/movements',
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
