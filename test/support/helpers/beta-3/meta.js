import { expect } from '@jest/globals'

const isoDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

/**
 * Asserts that a beta-3 POST returned 201 with the given data, the `meta` of
 * the record it created, and no warnings. A new record is at its first
 * revision and not yet corrected, so it was last updated when it was created.
 * @param {Object} response - API response
 * @param {Object} data - Expected `data`
 */
export function expectRecordCreated(response, data) {
  expect(response.statusCode).toBe(201)
  expect(response.json).toEqual({
    data,
    meta: {
      revision: 1,
      createdAt: expect.stringMatching(isoDateTime),
      updatedAt: expect.stringMatching(isoDateTime)
    },
    validation: {
      warnings: []
    }
  })
  expect(response.json.meta.updatedAt).toBe(response.json.meta.createdAt)
}
