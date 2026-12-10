import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest
} from '@jest/globals'
import { addAllureLink } from '~/test/support/helpers/allure-api-logger.js'
import {
  deleteCreatedClient,
  expectedClientWithSecrets
} from '~/test/support/helpers/client-sync.js'
import { DEFAULT_TENANT_SERVICE_NAME } from '~/test/apis/wasteMovementClientSyncApi.js'

// A sync takes much longer in perf, ext-test, and prod because those
// environments have many more clients. The Jest timeout for this file is 3
// minutes. The Undici timeout for sync is 2 minutes.
//
// CDP rate limits block this suite in perf, ext-test, and prod. Run it locally,
// or in dev and test.
jest.setTimeout(180000)

describe('Sync clients from DWT Client Sync Service', () => {
  let createdClientId

  beforeEach(async () => {
    await addAllureLink('/DWTA-335', 'DWTA-335', 'jira')
    createdClientId = undefined
  })

  afterEach(async () => {
    if (createdClientId) {
      await deleteCreatedClient(createdClientId)
    }
  })

  describe('Successful sync with cognito service to get client details', () => {
    it(
      'should return 200 when clients are synced' +
        ' @allure.label.tag:DWTA-335',
      async () => {
        const { statusCode, json } =
          await globalThis.apis.wasteMovementClientSyncAPI.syncClients()

        expect(statusCode).toBe(200)
        expect(json).toEqual({
          result: {
            totalServicesProcessed: expect.any(Number),
            services: [
              {
                serviceName: DEFAULT_TENANT_SERVICE_NAME,
                credentialsSynced: expect.any(Number)
              }
            ]
          }
        })
      }
    )

    it(
      'should increase credentialsSynced by 1 after creating a client' +
        ' @allure.label.tag:DWTA-335',
      async () => {
        const { statusCode: initialSyncStatus, json: initialSync } =
          await globalThis.apis.wasteMovementClientSyncAPI.syncClients()

        expect(initialSyncStatus).toBe(200)
        const initialCredentialsSynced =
          initialSync.result.services[0].credentialsSynced

        const { statusCode: createStatus, json: created } =
          await globalThis.apis.wasteMovementClientSyncAPI.createClient(
            globalThis.testConfig.clientSyncSmokeClientName ??
              `UAT_Sync_${Date.now()}`
          )

        expect(createStatus).toBe(200)
        createdClientId = created.clientId

        const { statusCode: secondSyncStatus, json: secondSync } =
          await globalThis.apis.wasteMovementClientSyncAPI.syncClients()

        expect(secondSyncStatus).toBe(200)
        expect(secondSync).toEqual({
          result: {
            totalServicesProcessed: expect.any(Number),
            services: [
              {
                serviceName: DEFAULT_TENANT_SERVICE_NAME,
                credentialsSynced: initialCredentialsSynced + 1
              }
            ]
          }
        })
      }
    )

    it(
      'should create a client and ensure the client exists in Cognito following a sync' +
        ' @allure.label.tag:DWTA-335',
      async () => {
        const clientName =
          globalThis.testConfig.clientSyncSmokeClientName ??
          `UAT_Sync_Create_${Date.now()}`
        const { statusCode: createStatus, json: created } =
          await globalThis.apis.wasteMovementClientSyncAPI.createClient(
            clientName
          )

        expect(createStatus).toBe(200)
        createdClientId = created.clientId

        const { statusCode: syncStatus } =
          await globalThis.apis.wasteMovementClientSyncAPI.syncClients()
        expect(syncStatus).toBe(200)

        const { statusCode, json: client } =
          await globalThis.apis.wasteMovementClientSyncAPI.getClient(
            createdClientId
          )

        expect(statusCode).toBe(200)
        expect(client.clientId).toBe(createdClientId)
        expect(client).toEqual(
          expectedClientWithSecrets(clientName, createdClientId, 1)
        )
      }
    )

    it(
      'should delete a client and ensure the client does not exist in Cognito following a sync' +
        ' @allure.label.tag:DWTA-335',
      async () => {
        const { statusCode: createStatus, json: created } =
          await globalThis.apis.wasteMovementClientSyncAPI.createClient(
            globalThis.testConfig.clientSyncSmokeClientName ??
              `UAT_Sync_Delete_${Date.now()}`
          )

        expect(createStatus).toBe(200)
        createdClientId = created.clientId

        const { statusCode: deleteStatus } =
          await globalThis.apis.wasteMovementClientSyncAPI.deleteClient(
            createdClientId,
            true
          )
        expect(deleteStatus).toBe(204)
        const deletedClientId = createdClientId
        createdClientId = undefined

        const { statusCode: syncStatus } =
          await globalThis.apis.wasteMovementClientSyncAPI.syncClients()
        expect(syncStatus).toBe(200)

        const { statusCode: getStatus, json } =
          await globalThis.apis.wasteMovementClientSyncAPI.getClient(
            deletedClientId
          )
        expect(getStatus).toBe(404)
        expect(json).toEqual({
          statusCode: 404,
          error: 'Not Found',
          message: `Client '${deletedClientId}' not found for tenant service '${DEFAULT_TENANT_SERVICE_NAME}'`
        })
      }
    )

    it(
      'should rotate a client secret and allow authentication with both secrets following a sync' +
        ' @allure.label.tag:DWTA-335',
      async () => {
        const { statusCode: createStatus, json: created } =
          await globalThis.apis.wasteMovementClientSyncAPI.createClient(
            globalThis.testConfig.clientSyncSmokeClientName ??
              `UAT_Sync_Rotate_${Date.now()}`
          )

        expect(createStatus).toBe(200)
        createdClientId = created.clientId
        const originalSecret = created.clientSecret

        const { statusCode: rotateStatus, json: rotated } =
          await globalThis.apis.wasteMovementClientSyncAPI.rotateClientSecret(
            createdClientId
          )

        expect(rotateStatus).toBe(200)
        expect(rotated.clientSecret).not.toBe(originalSecret)

        const { statusCode: syncStatus } =
          await globalThis.apis.wasteMovementClientSyncAPI.syncClients()
        expect(syncStatus).toBe(200)

        const { statusCode: newAuthStatus } =
          await globalThis.apis.cognitoOAuthApi.authenticate(
            createdClientId,
            rotated.clientSecret
          )
        expect(newAuthStatus).toBe(200)

        const { statusCode: oldAuthStatus } =
          await globalThis.apis.cognitoOAuthApi.authenticate(
            createdClientId,
            originalSecret
          )
        expect(oldAuthStatus).toBe(200)
      }
    )

    it(
      'should replace a client secret and reject the original secret following a sync' +
        ' @allure.label.tag:DWTA-335',
      async () => {
        const { statusCode: createStatus, json: created } =
          await globalThis.apis.wasteMovementClientSyncAPI.createClient(
            globalThis.testConfig.clientSyncSmokeClientName ??
              `UAT_Sync_Replace_${Date.now()}`
          )

        expect(createStatus).toBe(200)
        createdClientId = created.clientId
        const originalSecret = created.clientSecret

        const { statusCode: replaceStatus, json: replaced } =
          await globalThis.apis.wasteMovementClientSyncAPI.replaceClientSecret(
            createdClientId
          )

        expect(replaceStatus).toBe(200)
        expect(replaced.clientSecret).not.toBe(originalSecret)

        const { statusCode: syncStatus } =
          await globalThis.apis.wasteMovementClientSyncAPI.syncClients()
        expect(syncStatus).toBe(200)

        const { statusCode: newAuthStatus } =
          await globalThis.apis.cognitoOAuthApi.authenticate(
            createdClientId,
            replaced.clientSecret
          )
        expect(newAuthStatus).toBe(200)

        const { statusCode: oldAuthStatus } =
          await globalThis.apis.cognitoOAuthApi.authenticate(
            createdClientId,
            originalSecret
          )
        expect(oldAuthStatus).toBe(400)
      }
    )
  })
})
