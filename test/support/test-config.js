/**
 * Test configuration class that validates required environment variables
 */
export class TestConfig {
  constructor() {
    this.validateRequiredEnvVars()
  }

  /**
   * Validates that all required environment variables are present
   * @throws {Error} If any required environment variable is missing
   */
  validateRequiredEnvVars() {
    const requiredVars = [
      'WASTE_MOVEMENT_EXTERNAL_API_BASE_URL',
      'JIRA_BASE_URL',
      'PROXY_MODE'
    ]

    const missingVars = requiredVars.filter((varName) => !process.env[varName])

    if (missingVars.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missingVars.join(', ')}. ` +
          'These must be set in your CI environment or you might have to source the env.sh file.'
      )
    }
  }

  /**
   * Get the API code from environment variables
   * Mainly for use in production environments as the tests create a new API code for each run.
   * This is set in the globalSetup.js file.
   * @returns {string} The API code
   */
  get apiCode() {
    return process.env.API_CODE
  }

  /**
   * Get the organisation ID from environment variables
   * Mainly for use in production environments as the tests create a new organisation for each run.
   * This is set in the globalSetup.js file.
   * @returns {string} The organisation ID
   */
  get organisationId() {
    return process.env.ORGANISATION_ID
  }

  /**
   * Get the Cognito client ID from environment variables
   * @returns {string} The client ID
   */
  get cognitoClientId() {
    return process.env.COGNITO_CLIENT_ID
  }

  /**
   * Get the Cognito client secret from environment variables
   * @returns {string} The client secret
   */
  get cognitoClientSecret() {
    return process.env.COGNITO_CLIENT_SECRET
  }

  /**
   * Display name for the primary Cognito client (e.g. client.clientName on retrieve).
   * @returns {string|undefined}
   */
  get cognitoClientName() {
    return process.env.COGNITO_CLIENT_NAME
  }

  /**
   * Second Cognito client ID for cross-client ownership tests.
   * @returns {string|undefined}
   */
  get cognitoClientId2() {
    return process.env.COGNITO_CLIENT_ID_2
  }

  /**
   * Second Cognito client secret for cross-client ownership tests.
   * @returns {string|undefined}
   */
  get cognitoClientSecret2() {
    return process.env.COGNITO_CLIENT_SECRET_2
  }

  /**
   * Display name for the second Cognito client.
   * @returns {string|undefined}
   */
  get cognitoClientName2() {
    return process.env.COGNITO_CLIENT_NAME_2
  }

  get cognitoOAuthBaseUrl() {
    return process.env.COGNITO_OAUTH_BASE_URL
  }

  // Service auth password for the Waste Movement External API to connect to other services
  get serviceAuthPassword() {
    return process.env.SERVICE_AUTH_PASSWORD
  }

  // Service auth password for the Waste Organisation Backend to connect to other services
  get serviceAuthPasswordWasteOrganisationBackend() {
    return process.env.SERVICE_AUTH_PASSWORD_WASTE_ORGANISATION_BACKEND
  }

  get cdpDevApiKey() {
    return process.env.CDP_DEV_API_KEY
  }

  /**
   * Basic auth password for QA-only backend routes (e.g. GET /qa-non-prod/movements).
   * Set in dev/test CDP environments when running retrieve-movement tests.
   * @returns {string|undefined}
   */
  get authPasswordQaNonProd() {
    return process.env.AUTH_PASSWORD_QA_NON_PROD
  }

  /**
   * Basic auth password for POST /production-approval-tests (production-approval-tests user).
   * Set in CDP environments when running production approval API tests.
   * @returns {string|undefined}
   */
  get authPasswordProductionApprovalTests() {
    return process.env.AUTH_PASSWORD_PRODUCTION_APPROVAL_TESTS
  }

  /**
   * get JIRA base URL
   * @returns {string}
   */
  get jiraBaseUrl() {
    return process.env.JIRA_BASE_URL
  }

  /**
   * Get the HTTP proxy URL from environment variables
   * @returns {string} The proxy URL if set
   */
  get httpProxy() {
    return process.env.HTTP_PROXY
  }

  /**
   * Decide when to honour HTTP_PROXY (CDP sets it implicitly).
   * - off: never use proxy (ignore HTTP_PROXY)
   * - cdp: use proxy only for CDP-required external calls (e.g. Cognito)
   * - zap: use proxy for service calls so ZAP can observe traffic
   * @returns {'off'|'cdp'|'zap'}
   */
  get proxyMode() {
    const value = process.env.PROXY_MODE
    if (value === 'off' || value === 'cdp' || value === 'zap') {
      return value
    }
    throw new Error(
      `Invalid PROXY_MODE "${value}". Expected one of: off, cdp, zap.`
    )
  }

  /**
   * ZAP API key for REST API calls (session clear, report download).
   * @returns {string|undefined}
   */
  get zapApiKey() {
    return process.env.ZAP_API_KEY
  }

  /**
   * Get the environment name
   * @returns {string} The environment name
   */
  get environment() {
    return process.env.ENVIRONMENT
  }

  /**
   * Jest worker count for this run.
   * A missing or non-numeric MAX_WORKERS uses 3. Fewer workers keep API calls under the dev and test gateway limit.
   * @returns {number}
   */
  get maxWorkers() {
    return Number(process.env.MAX_WORKERS) || 3
  }

  /** */
  get wasteMovementExternalApiBaseUrl() {
    return process.env.WASTE_MOVEMENT_EXTERNAL_API_BASE_URL
  }

  /** */
  get wasteMovementBackendApiBaseUrl() {
    return process.env.WASTE_MOVEMENT_BACKEND_API_BASE_URL
  }

  get wasteOrganisationBackendApiBaseUrl() {
    return process.env.WASTE_ORGANISATION_BACKEND_API_BASE_URL
  }

  /**
   * Base URL for the DWT client-sync service.
   * @returns {string|undefined}
   */
  get wasteMovementClientSyncApiBaseUrl() {
    return process.env.WASTE_MOVEMENT_CLIENT_SYNC_API_BASE_URL
  }

  /**
   * The audience to call client-sync with an AWS STS token for, instead of
   * basic auth. Unset uses basic auth.
   * @returns {string|undefined}
   */
  get clientSyncStsAudience() {
    return process.env.CLIENT_SYNC_STS_AUDIENCE
  }

  /**
   * Check if additional logging is available
   * @returns {boolean} Whether additional logging is available
   */
  get isAdditionalLoggingEnabled() {
    return process.env.API_LOGGING === 'true'
  }

  /**
   * Exact client name for client-sync smoke creates in perf, ext-test, and production.
   * Optional in perf and ext-test, mandatory in production. Set it only in those
   * environments, and only when running `test:uat:client-sync-smoke`. Leave it
   * unset for `test:uat:client-sync`. When set, specs that create a client pass
   * this name instead of the generated one. Tests that send an invalid name, or
   * a case-variant of an existing name, keep the name written in the test. The
   * name must match `^[\w.-]+$` and be at most 128 characters.
   * @returns {string|undefined}
   */
  get clientSyncSmokeClientName() {
    const name = process.env.CLIENT_SYNC_SMOKE_CLIENT_NAME
    if (name == null || name === '') {
      return undefined
    }
    return name
  }

  /**
   * Whether Allure attachments should redact sensitive headers and body fields.
   * Set by `test:prod-smoke` and `test:uat:client-sync-smoke`.
   * @returns {boolean}
   */
  get redactSensitiveAllureHeaders() {
    return process.env.REDACT_SENSITIVE_ALLURE_HEADERS === 'true'
  }

  /**
   * Check if auth is disabled
   * @returns {boolean} Whether auth is disabled
   */
  get isAuthDisabled() {
    // Should we do this based on test pack? i.e if integration test, then auth is disabled? Maybe not changing it allows us to run integration pack in CDP envs?
    return process.env.AUTH_DISABLED === 'true'
  }
}

// Create a singleton instance
export const testConfig = new TestConfig()
