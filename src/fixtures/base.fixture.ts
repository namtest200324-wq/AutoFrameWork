/**
 * Custom Playwright fixtures shared by UI and API tests.
 *
 * Import `test` and `expect` from THIS file in every spec (not from
 * '@playwright/test') so all tests get the same auth and data setup:
 *
 *   import { test, expect } from '../../src/fixtures/base.fixture';
 *
 * Fixture overview
 * ---------------------------------------------------------------------------
 *  Worker scope (created once per worker process, reused by its tests)
 *   apiToken            Logs in ONCE via the API with USER_EMAIL/USER_PASSWORD.
 *   authStorageState    Logs in ONCE via the UI and saves cookies/localStorage.
 *
 *  Test scope (fresh for every test)
 *   apiContext          { client, users, orders } already authenticated.
 *   cleanup             Register delete actions. They run after the test,
 *                       pass or fail, newest first.
 *   testUser            A brand-new user created via the API and deleted
 *                       after the test. Includes the plain-text password.
 *   loginPage           LoginPage bound to the default (logged-out) page.
 *   dashboardPage       DashboardPage bound to the default page.
 *   authenticatedPage   The default page, already logged in as USER_EMAIL.
 *
 * Fixtures are lazy: a test that does not ask for `apiContext` never logs
 * in to the API, and a pure API test never starts a browser.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';
import { env, requireCredentials } from '../config/env';
import { ApiClient } from '../api/ApiClient';
import { OrderApi } from '../api/endpoints/OrderApi';
import { UserApi, type User } from '../api/endpoints/UserApi';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { buildUser } from '../utils/dataFactory';
import { CleanupStack } from '../utils/helpers';

/** Authenticated API helpers handed to tests. */
export interface ApiContext {
  /** Low-level client, for calls that have no endpoint class yet. */
  client: ApiClient;
  users: UserApi;
  orders: OrderApi;
}

/** A user created for one test; `password` is kept so the UI can log in. */
export type TestUser = User & { password: string };

interface TestFixtures {
  apiContext: ApiContext;
  cleanup: CleanupStack;
  testUser: TestUser;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  authenticatedPage: Page;
}

interface WorkerFixtures {
  apiToken: string;
  authStorageState: string;
}

/** Saved login state lives outside test-results so it is never uploaded as a CI artifact. */
const AUTH_DIR = path.resolve(__dirname, '..', '..', '.auth');

export const test = base.extend<TestFixtures, WorkerFixtures>({
  // ---------------------------------------------------------------------------
  // Worker-scoped: shared auth
  // ---------------------------------------------------------------------------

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

  authStorageState: [
    async ({ browser, playwright }, use, workerInfo) => {
      // Worker fixtures run before the test-level config is applied,
      // so set the test-id attribute explicitly for this one-off login.
      playwright.selectors.setTestIdAttribute(env.testIdAttribute);

      fs.mkdirSync(AUTH_DIR, { recursive: true });
      const statePath = path.join(
        AUTH_DIR,
        `${workerInfo.project.name}-worker${workerInfo.workerIndex}.json`,
      );

      const { email, password } = requireCredentials();
      const context = await browser.newContext({ baseURL: env.baseUrl });
      try {
        const page = await context.newPage();
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await loginPage.login(email, password);
        await new DashboardPage(page).waitForLoaded();
        await context.storageState({ path: statePath });
      } finally {
        await context.close();
      }

      await use(statePath);
      fs.rmSync(statePath, { force: true });
    },
    { scope: 'worker' },
  ],

  // ---------------------------------------------------------------------------
  // Test-scoped: API
  // ---------------------------------------------------------------------------

  apiContext: async ({ playwright, apiToken }, use) => {
    const request = await playwright.request.newContext();
    const client = new ApiClient(request, { token: apiToken });
    await use({ client, users: new UserApi(client), orders: new OrderApi(client) });
    await request.dispose();
  },

  // Depends on apiContext so the API connection is still open while
  // cleanup runs (Playwright tears fixtures down in reverse order).
  cleanup: async ({ apiContext: _apiOpenDuringCleanup }, use) => {
    const stack = new CleanupStack();
    await use(stack);
    await stack.runAll();
  },

  testUser: async ({ apiContext }, use) => {
    const payload = buildUser();
    const created = await apiContext.users.create(payload);
    await use({ ...created, password: payload.password });
    await apiContext.users.deleteIfExists(created.id);
  },

  // ---------------------------------------------------------------------------
  // Test-scoped: UI
  // ---------------------------------------------------------------------------

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },

  // Reuses the standard `page`, so video/trace/screenshot settings still apply.
  authenticatedPage: async ({ page, context, authStorageState }, use) => {
    await context.setStorageState(authStorageState);
    await use(page);
  },
});

export { expect };
