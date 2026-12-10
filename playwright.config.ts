/**
 * Playwright configuration. All values come from src/config/env.ts.
 *
 * Projects:
 *   api                        tests/api: no browser, runs once
 *   chromium, firefox, webkit  tests/ui: every UI test on every browser
 *
 * Run one project:   npx playwright test --project=chromium
 * Run by tag:        npx playwright test --grep @smoke
 */
import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',

  // Every test in every file runs in parallel. Tests must not depend on each other.
  fullyParallel: true,
  // Fails the CI build if someone leaves test.only in the code.
  forbidOnly: env.isCI,
  // Retries: 2 on CI, 1 locally.
  retries: env.isCI ? 2 : 1,
  // Fewer workers on CI runners (usually 2 vCPU); all cores locally.
  workers: env.isCI ? 2 : undefined,

  // Per-test timeout. Slow pages raise only their own assertion timeouts
  // (see DashboardPage) instead of raising this for everyone.
  timeout: 60_000,
  expect: {
    // Web-first assertions retry until this timeout: this is the UI "retry".
    timeout: env.expectTimeout,
  },

  reporter: [
    [env.isCI ? 'github' : 'list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['junit', { outputFile: 'reports/junit/results.xml' }],
    [
      'allure-playwright',
      {
        resultsDir: 'allure-results',
        environmentInfo: {
          TEST_ENV: env.testEnv,
          BASE_URL: env.baseUrl,
          API_URL: env.apiUrl,
          NODE_VERSION: process.version,
        },
      },
    ],
  ],

  use: {
    baseURL: env.baseUrl,
    headless: env.headless,
    testIdAttribute: env.testIdAttribute,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,

    // Evidence only when a test fails. Nothing is kept for passing tests.
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'api',
      testDir: './tests/api',
      // API tests do not need a browser; the base URL is not used here.
      use: { baseURL: env.apiUrl },
    },
    {
      name: 'chromium',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testDir: './tests/ui',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testDir: './tests/ui',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
