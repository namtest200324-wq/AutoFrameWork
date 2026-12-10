/**
 * Playwright configuration. All values come from src/config/env.ts.
 *
 * Projects (one per application under test):
 *   saucedemo        tests/saucedemo: SauceDemo UI suite, Chromium 1280x720
 *   restful-booker   tests/restfulbooker: Restful Booker API suite (no browser)
 *
 * Run one project:   npx playwright test --project=saucedemo
 * Run by tag:        npx playwright test --grep @smoke
 *
 * To add another app: give it its own tests/<app> folder and a project
 * below with its own baseURL (from env.ts) and browser settings.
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
  // (pass env.slowTimeout to that one assertion) instead of raising this for everyone.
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
    // SLOW_MO=500 waits 500ms before each click/fill/navigation. Debugging aid only.
    launchOptions: { slowMo: env.slowMo },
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
      // SauceDemo (https://www.saucedemo.com): Chromium at 1280x720.
      // The app uses data-test="..." attributes, so getByTestId() reads those.
      name: 'saucedemo',
      testDir: './tests/saucedemo',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        baseURL: env.sauceDemoUrl,
        testIdAttribute: 'data-test',
      },
    },
    {
      // Restful Booker API (https://restful-booker.herokuapp.com). No browser is started:
      // the tests only use API fixtures.
      name: 'restful-booker',
      testDir: './tests/restfulbooker',
    },
  ],
});
