# Test Framework Documentation

## Overview

This test suite uses Jest for unit and integration testing, ensuring clean and reliable tests for the Digital Waste Tracking service. The framework integrates with Allure for comprehensive test reporting.

## Beta-3 Movement API on shared Compose

From the repository root with Node dependencies installed, start a disposable stack and run the HTTP suite.

```sh
WASTE_MOVEMENT_API_VERSION=0.34.0 docker compose -f shared-compose/compose.yml up -d --wait waste-tracking-id-backend waste-movement-api
npm run test:uat:movement-api
```

This opt-in Jest suite uses the shared Compose fixture on loopback port 3007. Set `MOVEMENT_API_PORT` for a different local port. Each run creates synthetic records. No CDP secrets or OAuth setup are required.

The tests exercise collections (DWTC-357), movement summaries (449), delivery retrieval and recording (451 and 452), cancellation (436) and write metadata (Movement API PR #57). They check observable behaviour through HTTP. Database history and gateway behaviour require separate checks. The default gateway suite remains independent.

## Jest Test Structure

Tests are written using Jest's describe/it syntax and organized by feature in the `test/specs/` directory.

### Usage

```javascript
import { describe, it, expect, beforeEach } from '@jest/globals'

describe('Waste Movement API', () => {
  let wasteReceiptData

  beforeEach(() => {
    wasteReceiptData = generateBaseWasteReceiptData()
  })

  it('should create a waste movement successfully', async () => {
    const response =
      await globalThis.apis.wasteMovementExternalAPI.receiveMovement(
        wasteReceiptData
      )

    expect(response.statusCode).toBe(200)
    expect(response.data).toHaveProperty('wasteTrackingId')
  })
})
```

### Available APIs

- `globalThis.apis.wasteMovementExternalAPI` - Waste Movement API
- `globalThis.apis.wasteOrganisationBackendAPI` - Organisation backend API (includes `createOrUpdateOrganisation`)
- `globalThis.apis.wasteMovementBackendAPI` - Waste Movement Backend API
- `globalThis.apis.wasteMovementClientSyncAPI` - DWT client-sync API (`getClients`, `getClient`, `createClient`, `deleteClient`, `rotateClientSecret`, `purgeClientSecret`, `replaceClientSecret`, `syncClients`)
- `globalThis.apis.cognitoOAuthApi` - OAuth2 Authentication API

### Key Benefits

- ✅ **Modern Testing**: Uses Jest, a popular and well-maintained testing framework
- ✅ **Test Isolation**: Each test gets fresh API instances automatically
- ✅ **Parallel Safe**: No shared state between tests
- ✅ **Allure Integration**: Comprehensive test reporting with allure-jest
- ✅ **ES Modules**: Full support for modern JavaScript module syntax

## Writing Tests

### Test Files

Create `.test.js` files in the `test/specs/` directory:

```javascript
import { describe, it, expect, beforeEach } from '@jest/globals'
import { generateBaseWasteReceiptData } from '../../support/test-data-manager.js'

describe('Waste Movement Management', () => {
  let testData

  beforeEach(() => {
    testData = generateBaseWasteReceiptData()
  })

  it('should create a new waste movement', async () => {
    const response =
      await globalThis.apis.wasteMovementExternalAPI.receiveMovement(testData)

    expect(response.statusCode).toBe(200)
    expect(response.data).toHaveProperty('wasteTrackingId')
  })
})
```

### Test Structure

Follow the Arrange-Act-Assert pattern:

```javascript
describe('Feature Name', () => {
  let testData

  beforeEach(() => {
    // Arrange - setup test data
    testData = generateBaseWasteReceiptData()
  })

  it('should perform the expected action', async () => {
    // Act - perform the action
    const response =
      await globalThis.apis.wasteMovementExternalAPI.receiveMovement(testData)

    // Assert - verify the result
    expect(response.statusCode).toBe(200)
    expect(response.data).toHaveProperty('wasteTrackingId')
  })
})
```

### Best Practices

1. **Use descriptive test names** - Describe what the test verifies
2. **Follow Arrange-Act-Assert pattern** - Setup, Action, Verification
3. **Test one behavior** - Each test should verify one specific behavior
4. **Use async/await** - All API calls are asynchronous
5. **Check status codes** - Always verify the HTTP response status
6. **Use beforeEach for setup** - Initialize test data before each test
7. **Group related tests** - Use describe blocks to organize tests logically

### Common Patterns

```javascript
// Testing successful API calls
const response = await globalThis.apis.wasteMovementExternalAPI.getHealth()
expect(response.statusCode).toBe(200)
expect(response.data).toEqual({ message: 'success' })

// Testing error scenarios
const errorResponse =
  await globalThis.apis.wasteMovementExternalAPI.receiveMovement(invalidData)
expect([404, 400]).toContain(errorResponse.statusCode)

// Testing data creation
const newData = generateBaseWasteReceiptData()
const createResponse =
  await globalThis.apis.wasteMovementExternalAPI.receiveMovement(newData)
expect(createResponse.statusCode).toBe(200)
expect(createResponse.data).toHaveProperty('wasteTrackingId')

// Testing with test.each for multiple scenarios
it.each([[12.5], [500], [0]])(
  'should accept concentration value of %f mg/kg',
  async (concentrationValue) => {
    // Test implementation
  }
)
```

## API Factory

The test framework uses an API factory pattern. Each test gets a new set of API clients so request state, including the bearer token, does not carry over. Fresh payloads in each test keep tests independent.

### Available API Instances

- `globalThis.apis.wasteMovementExternalAPI` - Waste Movement API for managing waste movements
- `globalThis.apis.wasteOrganisationBackendAPI` - Organisation backend API
- `globalThis.apis.wasteMovementBackendAPI` - Waste Movement Backend API
- `globalThis.apis.wasteMovementClientSyncAPI` - DWT client-sync API (`getClients`, `getClient`, `createClient`, `deleteClient`, `rotateClientSecret`, `purgeClientSecret`, `replaceClientSecret`, `syncClients`)
- `globalThis.apis.cognitoOAuthApi` - OAuth2 Authentication API for client credentials flow

### API Factory Implementation

`test/support/jest/setup.js` creates the clients before each test and closes them afterward:

```javascript
beforeAll(() => {
  globalThis.testConfig = testConfig
})

beforeEach(() => {
  globalThis.apis = ApiFactory.create()
})

afterEach(async () => {
  await globalThis.apis?.close()
  delete globalThis.apis
})
```

`globalThis` in a worker is not the `globalThis` used by `global-setup.js` and `global-teardown.js`. Those two files share a parent process and their own API clients.

## Test Configuration

The test suite automatically validates required environment variables and provides global access to configuration:

```javascript
// Access configuration globally
const clientId = globalThis.testConfig.cognitoClientId
const clientSecret = globalThis.testConfig.cognitoClientSecret
const clientName = globalThis.testConfig.cognitoClientName
const clientName2 = globalThis.testConfig.cognitoClientName2
const environment = globalThis.testConfig.environment
```

### Configuration Validation

The test suite validates that all required environment variables are present when tests start. If any required variables are missing, tests will fail with a clear error message.

## Global Setup

Before Jest workers start, `test/support/jest/global-setup.js` runs in the parent process and:

1. Assigns `globalThis.testConfig` and creates `globalThis.apis` for that process
2. When `API_CODE` or `ORGANISATION_ID` is unset, creates an organisation and writes both values to `process.env`. Production must already have both set
3. When `PROXY_MODE=zap`, initialises the ZAP session (see [ZAP security scan](#zap-security-scan-two-step))

Workers inherit `process.env`. Tests read the identifiers as `globalThis.testConfig.apiCode` and `globalThis.testConfig.organisationId`. See `CONFIGURATION.md`.

Global setup always runs. `npm run test:zap-gate` sets `API_CODE` and `ORGANISATION_ID` so setup does not create an organisation, and sets `PROXY_MODE=off` so it does not open a ZAP session.

## Environment Configuration

Some tests require environment variables to be set. Before running tests, configure your environment:

```bash
# Source the environment variables
source ../env.sh

# Then run your tests
npm test
```

`MAX_WORKERS` sets how many Jest workers run in parallel. A missing or non-numeric value uses 3. See `CONFIGURATION.md` for detailed setup instructions.

## Test Organization

The test suite is organized by feature and functionality:

- `test/specs/Authentication/` - OAuth2 authentication tests
- `test/specs/Security/ZapGate/` - ZAP passive scan gate (second Jest run after scan)
- `test/specs/WasteMovementExternalAPI/phase-1/CreateWasteMovement/` - Waste movement creation tests
- `test/specs/WasteMovementExternalAPI/phase-1/UpdateWasteMovement/` - Waste movement update tests
- `test/specs/WasteMovementExternalAPI/phase-parity/` - Integration tests that send the same value to phase 1 and phase 2. See the README in that folder.

### Test Categories

Tests are organized into logical groups:

- **Authentication Tests** - OAuth2 client credentials flow
- **EWC Codes Validation** - European Waste Catalogue codes validation
- **POPs Indicator Validation** - Persistent Organic Pollutants validation
- **Treatment Codes Validation** - Disposal and recovery codes validation
- **Hazardous Concentration Validation** - Chemical component concentration validation
- **Weight Estimate Validation** - Waste weight estimate indicators
- **Receiving Site ID Validation** - Site ownership and existence validation

## Running Tests

- `npm test` - Run UAT profile tests (`test:uat` by default)
- `npm run test:integration` - Integration API tests (excludes `@Authentication`)
- `npm run test:uat` - UAT profile including bulk upload and authentication
- `npm run test:uat:phase-parity` - Phase parity tests (left out of `test:uat`)
- `npm run test:uat:beta-3` - The beta-3 POST suite, based on the beta-2 scenario pack. Use the standard test credentials and an environment with beta-3 enabled. For shared Compose, start the gateway with `API_VERSIONS_ENABLED=beta-1,beta-2,beta-3`. This profile creates synthetic records through beta-3.
- `npm run test:smoke` - Tests tagged `@smoke`
- `npm run test:prod-smoke` - Tests tagged `@prod-smoke` (A small subset of tests to run after production releases). Sets `REDACT_SENSITIVE_ALLURE_HEADERS` so Allure hides `authorization`, `x-dwt-client-id`, and `x-api-key` headers, and `access_token`, `clientSecret`, `client_secret`, `clientName`, `refresh_token`, and `id_token` in bodies. Bearer `Authorization` values are always hidden
- `npm run test:uat:client-sync` - Client-sync specs, one at a time (`--runInBand`). Sync refreshes every cached client. Those calls live in `test/specs/ClientSync/sync-clients.test.js`
- `npm run test:uat:client-sync-smoke` - Client-sync tests tagged `@client-sync-smoke`, one at a time (`--runInBand`). For perf, ext-test, and production, where a sync times out because those environments have a lot of users. These tests do not call sync. See [Client-sync smoke tests](#client-sync-smoke-tests)
- `npm run test:zap-gate` - ZAP gate only (`PROXY_MODE=off`, with `API_CODE` and `ORGANISATION_ID` set so setup skips organisation creation; requires scan artefacts)
- `jest` - Run Jest directly without report scripts
- `jest --testPathPattern=test/specs/Authentication/` - Run specific test directories
- `jest --testNamePattern="should authenticate successfully"` - Run tests matching a pattern

The beta-2 and beta-3 packs are maintained separately. When fixing a scenario or fixture that applies to both versions, check the corresponding file in the other pack and update it where the contracts still agree.

### Client-sync smoke tests

`npm run test:uat:client-sync-smoke` is for perf, ext-test, and production. Those environments have a lot of users, so a sync call times out. It runs every ClientSync test whose name contains `@client-sync-smoke`. The tagged cases create a client and authenticate, delete a client, list every client and check its field names and formats, rotate a secret, replace a secret, and purge the oldest secret. None of them call sync.

`CLIENT_SYNC_SMOKE_CLIENT_NAME` is optional in perf and ext-test, and mandatory in production. Set it only in those environments, and only when running `npm run test:uat:client-sync-smoke`. Leave it unset for `npm run test:uat:client-sync`. The name must match `^[\w.-]+$` and be at most 128 characters. When it is unset, each test passes the generated name to `createClient`. When it is set, specs that create a client pass this name instead. Tests that send an invalid name, or a second name that differs only by case, still pass the name written in the test.

The smoke script runs one test at a time. With the fixed name set, overlapping creates would both ask for that name and one would receive 409. A run that stops before delete leaves that name in place; the next create then returns 409 until that client is deleted by hand. `afterEach` deletes a client the test still holds and expects 204.

The script sets `REDACT_SENSITIVE_ALLURE_HEADERS`, the same flag as `test:prod-smoke`. Allure then hides `authorization`, `x-dwt-client-id`, and `x-api-key` headers, and `access_token`, `clientSecret`, `client_secret`, `clientName`, `refresh_token`, and `id_token` in bodies. Redaction applies to Allure attachments when `API_LOGGING=true`.

**Source env and open Allure report:**

- `npm run source:clean:test:integration:report` — integration tests
- `npm run source:clean:test:uat:report` — UAT profile
- `npm run source:clean:test:integration-zap:report` — ZAP scan + gate (see below)

**Note:** Use `jest` directly for debugging to avoid the report generation step that runs after tests.

## ZAP security scan (two-step)

OWASP ZAP passive scanning is intended for **Docker Compose CI** (internal HTTP service URLs), not CDP HTTPS endpoints. When `PROXY_MODE=zap`, API traffic is proxied through ZAP. The **scan** and **gate** are separate Jest runs so the gate can run with `PROXY_MODE=off` and read reports from disk.

### Flow

1. **Scan** — set `PROXY_MODE=zap` and `HTTP_PROXY` to the ZAP proxy (e.g. in `env.sh`), then run integration tests:
   - `test/support/jest/global-setup.js` — resolves API code and organisation ID, then `newSession` and disable passive scan rules listed in `zapPassiveScanRulesToDisable`
   - Tests execute through the proxy
   - `test/support/jest/global-teardown.js` — writes `zap-report/zap.json`, `zap.html`, and `alerts-summary.json`
2. **Gate** — `npm run test:zap-gate` (`PROXY_MODE=off`, `API_CODE` and `ORGANISATION_ID` set):
   - `test/specs/Security/ZapGate/zap-gate.test.js` — asserts artefacts exist, attaches all three reports to Allure, fails when `alertsSummary.High !== 0`

`npm run source:clean:test:integration-zap:report` runs `report:clean`, scan, gate, Allure generate, and opens the report (sources `env.sh` first).

### Environment variables

| Variable          | Scan run                   | Gate run                     |
| ----------------- | -------------------------- | ---------------------------- |
| `PROXY_MODE`      | `zap`                      | `off`                        |
| `HTTP_PROXY`      | ZAP proxy and REST API URL | ignored when `off`           |
| `ZAP_API_KEY`     | ZAP API key                | not used                     |
| `API_CODE`        | created by setup if unset  | set, so setup skips creation |
| `ORGANISATION_ID` | created by setup if unset  | set, so setup skips creation |

`PROXY_MODE` also supports `cdp` (proxy external calls only, e.g. Cognito). See `test/support/test-config.js`.

### Passive scan rules disabled for CI

Docker Compose uses HTTP and Basic auth on the internal network, which triggers ZAP plugin **10105** (Authentication Credentials Captured). Plugin ids to disable are listed in `test/support/jest/global-setup.js` (`setPassiveScannerAlertThreshold` → `OFF`). Add or remove ids there as needed; the gate still expects `High: 0` in `alerts-summary.json`.

### Artefacts

| Path                             | Written by       | Used by gate       |
| -------------------------------- | ---------------- | ------------------ |
| `zap-report/zap.json`            | `globalTeardown` | Allure attachment  |
| `zap-report/zap.html`            | `globalTeardown` | Allure attachment  |
| `zap-report/alerts-summary.json` | `globalTeardown` | Assertion + Allure |

`npm run report:clean` removes `zap-report/` along with `allure-results/` and `allure-report/`.

## Allure Reporting

The test suite integrates with Allure for comprehensive test reporting:

- `npm run report:generate` - Generate Allure report from test results
- `npm run report:open` - Open the generated report in browser
- `npm run report:clean` - Clean Allure and `zap-report/` directories
- `npm run report:publish` - Generate and publish reports

## Troubleshooting

### Common Issues

**Tests hanging or not completing:**

- Check that all async operations use `await`
- Ensure no infinite loops in test logic
- Verify Jest timeout settings in `jest.config.js`

**API connection errors:**

- Verify network connectivity
- Check if APIs are accessible from your environment
- Verify environment variables are set correctly

**Import errors:**

- Ensure all imports use the correct ES module syntax
- Check that file paths are correct
- Verify Jest configuration supports ES modules

### Getting Help

1. Check Jest configuration in `jest.config.js`
2. Review test setup in `test/support/jest/setup.js`
3. Look at existing test examples in `test/specs/`
4. Check Jest documentation for syntax and best practices
