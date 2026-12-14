import { expect } from '@jest/globals'
import { DEFAULT_TENANT_SERVICE_NAME } from '~/test/apis/wasteMovementClientSyncApi.js'

// Fractional seconds are optional. Some Cognito secrets omit them
// (2026-07-03T09:08:58+00:00); others include up to six digits.
const CREATED_AT_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?\+00:00$/

/**
 * Matcher for one cached secret metadata entry (id and createdAt only).
 * @param {string} clientId - Cognito client id
 * @returns {{ createdAt: Object, id: Object }}
 */
export function expectedSecretMatcher(clientId) {
  return {
    createdAt: expect.stringMatching(CREATED_AT_PATTERN),
    id: expect.stringMatching(
      new RegExp(`^${clientId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}--\\d+$`)
    )
  }
}

/**
 * Expected GET client body with a fixed number of secret metadata entries.
 * @param {string} clientName - Cognito client name
 * @param {string} clientId - Cognito client id
 * @param {number} secretsCount - Expected secrets array length (1 or 2)
 * @param {string} [tenantServiceName=DEFAULT_TENANT_SERVICE_NAME] - Tenant service name
 * @returns {Object}
 */
export function expectedClientWithSecrets(
  clientName,
  clientId,
  secretsCount,
  tenantServiceName = DEFAULT_TENANT_SERVICE_NAME
) {
  return {
    clientName,
    clientId,
    tenantServiceName,
    secrets: Array.from({ length: secretsCount }, () =>
      expectedSecretMatcher(clientId)
    )
  }
}

/**
 * Delete a client left by a test and assert the delete succeeded.
 * @param {string} clientId - Cognito client id returned from create
 * @returns {Promise<void>}
 */
export async function deleteCreatedClient(clientId) {
  const { statusCode } =
    await globalThis.apis.wasteMovementClientSyncAPI.deleteClient(
      clientId,
      true
    )
  expect(statusCode).toBe(204)
}
