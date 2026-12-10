/**
 * Base fixtures shared by every suite. App-specific suites extend this
 * (see saucedemo.fixture.ts), so they all get the same building blocks.
 *
 * Fixture overview
 * ---------------------------------------------------------------------------
 *  Worker scope (created once per worker process, reused by its tests)
 *   apiToken     Logs in ONCE via the API (API_URL + USER_EMAIL/USER_PASSWORD).
 *
 *  Test scope (fresh for every test)
 *   apiContext   { client }: an authenticated ApiClient. Add endpoint
 *                classes here when an app under test has an API.
 *   cleanup      Register delete actions. They run after the test,
 *                pass or fail, newest first.
 *
 * Fixtures are lazy: a test that never asks for `apiContext` never logs in
 * to the API, so UI-only suites need no API configuration at all.
 */
import { test as base, expect } from '@playwright/test';
import { requireCredentials } from '../config/env';
import { ApiClient } from '../api/ApiClient';
import { CleanupStack } from '../utils/helpers';

/** Authenticated API helpers handed to tests. */
export interface ApiContext {
  /** Low-level client; add endpoint classes next to it as they are created. */
  client: ApiClient;
}

interface TestFixtures {
  apiContext: ApiContext;
  cleanup: CleanupStack;
}

interface WorkerFixtures {
  apiToken: string;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  apiToken: [
    async ({ playwright }, use) => {
      const request = await playwright.request.newContext();
      let token: string;
      try {
        token = await new ApiClient(request).login(requireCredentials());
      } finally {
        await request.dispose();
      }
      await use(token);
    },
    { scope: 'worker' },
  ],

  apiContext: async ({ playwright, apiToken }, use) => {
    const request = await playwright.request.newContext();
    const client = new ApiClient(request, { token: apiToken });
    await use({ client });
    await request.dispose();
  },

  cleanup: async ({}, use) => {
    const stack = new CleanupStack();
    await use(stack);
    await stack.runAll();
  },
});

export { expect };
