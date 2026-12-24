// The local Movement API accepts the Compose service fixture directly.
// No external gateway, OAuth or organisation provisioning is needed.
export default {
  testEnvironment: 'allure-jest/node',
  transform: {},
  testMatch: ['<rootDir>/test/compose/movement-api/*.test.js'],
  testTimeout: 30000,
  verbose: true
}
