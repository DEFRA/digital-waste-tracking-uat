digital-waste-tracking-uat

The template to create a service that runs Jest tests against an environment.

- [Local](#local)
  - [Requirements](#requirements)
    - [Node.js](#nodejs)
  - [Setup](#setup)
  - [Running local tests](#running-local-tests)
  - [Debugging local tests](#debugging-local-tests)
- [Production](#production)
  - [Debugging tests](#debugging-tests)
- [Licence](#licence)
  - [About the licence](#about-the-licence)

## Local Development

### Requirements

#### Node.js

Please install [Node.js](http://nodejs.org/) `>= v22.23.4` and [npm](https://nodejs.org/) `>= v9`. You will find it
easier to use the Node Version Manager [nvm](https://github.com/creationix/nvm).

The Node.js version was bumped because of CVEs.

To use the correct version of Node.js for this application, via nvm:

```bash
nvm use
```

### Setup

Install application dependencies:

```bash
npm install
```

#### Environment Configuration

For OAuth authentication tests, you need to set up environment variables. Use the provided template:

```bash
# Copy the template and fill in your credentials
cp env.sh.template env.sh

# Edit env.sh with your actual credentials
# Then source it before running tests
source ./env.sh
```

**Note:** The `env.sh` file is gitignored to prevent committing sensitive credentials. Each developer should create their own copy from the template.

See `test/CONFIGURATION.md` for detailed setup instructions.

### Running local tests

Start application you are testing on the url specified in your test configuration.

```bash
npm test
```

**Note:** The default `npm test` command runs all tests with Allure reporting. To run tests without reporting, use `jest` directly.

### API rate limits and test workers

Private APIs in `dev` and `test` default to **25 requests/second**, with a **burst limit of 25**. See [CDP's default API throttling limits](https://portal.cdp-int.defra.cloud/documentation/faq/api-gateway.md#what-are-the-default-api-throttling-limits).

Jest reads `testConfig.maxWorkers` when it loads its config. Set `MAX_WORKERS` in `env.sh` before Jest starts. A missing or non-numeric value uses **3**. Fewer workers reduce request bursts. This does not enforce a request rate. Avoid overlapping runs and check the environment's limits before raising `MAX_WORKERS`.

If 429s persist, run sequentially:

```bash
npm run test:integration -- --runInBand
```

### Available NPM Scripts

```bash
# Run tests with reporting
npm test

# Run specific tests by name pattern
npm run test-name-pattern -- "should successfully create a new waste movement with valid data"
npm run test-name-pattern -- "Waste Movement Creation"
npm run test-name-pattern -- "POPs"

# Run specific tests with full report workflow
npm run source:clean:test-name-pattern:report -- "should successfully create a new waste movement with valid data"

# Code formatting and linting
npm run format          # Format code with Prettier
npm run format:check    # Check code formatting
npm run lint            # Run ESLint
npm run lint:fix        # Fix ESLint issues

# Test reporting
npm run report:generate # Generate Allure report
npm run report:open     # Open Allure report in browser
npm run report:clean    # Clean Allure and zap-report directories
npm run report:publish  # Publish results to S3

# ZAP scan + gate (Docker Compose; sources env.sh)
npm run source:clean:test:integration-zap:report

# Development setup
npm run setup:husky     # Setup Git hooks
```

### Debugging local tests

```bash
# Debug specific tests using Jest patterns
jest --testNamePattern="should authenticate successfully"

# Debug a specific test file
jest test/specs/Authentication/oauth2-authentication.test.js

# Debug the full test suite
jest

# Run tests in watch mode for development
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

**Note:** When debugging, run `jest` directly instead of `npm test` to avoid the report generation step that runs after the tests.

### Running Specific Tests

The test suite includes a powerful test selection feature that allows you to run specific tests by name pattern:

#### Basic Test Selection

```bash
# Run tests by exact test name
npm run test-name-pattern -- "should successfully create a new waste movement with valid data"

# Run tests by describe block name
npm run test-name-pattern -- "Waste Movement Creation"

# Run tests by partial match
npm run test-name-pattern -- "POPs"
npm run test-name-pattern -- "hazardous"
npm run test-name-pattern -- "should successfully create"
```

#### Test Selection with Full Report Workflow

```bash
# Run specific tests with complete report generation
npm run source:clean:test-name-pattern:report -- "should successfully create a new waste movement with valid data"
```

This command:

1. Sources environment variables
2. Cleans previous test results
3. Runs only the matching tests
4. Generates Allure report
5. Opens the report in your browser

**Pattern Matching Examples:**

- **Exact test name**: `"should authenticate successfully with valid client credentials"`
- **Describe block**: `"Waste Movement Creation"`
- **Partial match**: `"POPs"` (runs all tests containing "POPs")
- **Case sensitive**: Patterns are case-sensitive and match against the full test hierarchy

### Test Reporting

The test suite uses Allure for generating detailed test reports. Available reporting commands:

```bash
# Generate and open test report (cleans previous results first)
npm run source:clean:test:uat:report

# Generate test report only
npm run report:generate

# Open existing report
npm run report:open

# Clean test results
npm run report:clean

# Publish results to S3 (used in CI/CD)
npm run report:publish
```

## Production

### Running the tests

Tests are run from the CDP-Portal under the Test Suites section. Before any changes can be run, a new docker image must be built, this will happen automatically when a pull request is merged into the `main` branch.
You can check the progress of the build under the actions section of this repository. Builds typically take around 1-2 minutes.

The results of the test run are made available in the portal.

Client-sync smoke tests for perf, ext-test, and production are `npm run test:uat:client-sync-smoke`. Those tests do not call sync. A sync times out in those environments because they have a lot of users. `CLIENT_SYNC_SMOKE_CLIENT_NAME` is optional in perf and ext-test and mandatory in production. Set it only in those environments. The script redacts client secrets and client names in the Allure report. See `test/README.md`.

## Requirements of CDP Environment Tests

1. Your service builds as a docker container using the `.github/workflows/publish.yml`
   The workflow tags the docker images allowing the CDP Portal to identify how the container should be run on the platform.
   It also ensures its published to the correct docker repository.

2. The Dockerfile's entrypoint script should return exit code of 0 if the test suite passes or 1/>0 if it fails

3. Test reports should be published to S3 using the script in `./bin/publish-tests.sh`

## Running on GitHub

Alternatively you can run the test suite as a GitHub workflow.
Test runs on GitHub are not able to connect to the CDP Test environments. Instead, they run the tests against a version of the services running in docker.

### GitHub Workflows

The repository includes several GitHub workflows:

- **`.github/workflows/publish.yml`**: Automatically builds and publishes Docker images when changes are pushed to the `main` branch
- **`.github/workflows/journey-tests.yml`**: Runs the test suite against Docker containers (can be triggered manually or by other workflows)
- **`.github/workflows/check-pull-request.yml`**: Runs checks on pull requests

### Local Docker Testing

A docker compose `compose.yml` is included for local testing, which includes:

- **MongoDB**: Database for the application with initialization scripts
- **Redis**: Caching layer
- **LocalStack**: AWS service emulation (S3, SQS, SNS, DynamoDB) with bucket setup
- **Selenium Chrome**: Headless browser for UI testing

The compose file includes initialization scripts in `docker/scripts/` for setting up databases and AWS resources:

- `docker/scripts/mongodb/10-database-setup.js` - MongoDB database initialization
- `docker/scripts/localstack/10-setup-buckets.sh` - S3 bucket setup for LocalStack

To start the local environment:

```bash
docker compose up -d
```

Steps for local Docker testing:

1. Edit the `compose.yml` to include your services
2. Modify the scripts in `docker/scripts/` to pre-populate the database and create LocalStack resources
3. Test the setup locally with `docker compose up` and `npm test`
4. Set up the workflow trigger in `.github/workflows/journey-tests.yml`

By default, the provided workflow will run when triggered manually from GitHub or when triggered by another workflow.

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government licence v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
