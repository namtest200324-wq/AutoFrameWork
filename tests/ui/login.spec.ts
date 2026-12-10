/**
 * Login UI tests.
 *
 * Contains:
 *   - Example #1 (UI):        login with the configured account
 *   - Example #3 (API + UI):  create a user via API, log in with it via UI
 */
import { test, expect } from '../../src/fixtures/base.fixture';
import { requireCredentials } from '../../src/config/env';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { buildPassword } from '../../src/utils/dataFactory';

test.describe('Login', { tag: '@ui' }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'user can log in with valid credentials',
    { tag: ['@smoke', '@regression'] },
    async ({ loginPage, dashboardPage }) => {
      const { email, password } = requireCredentials();

      await loginPage.login(email, password);

      await dashboardPage.waitForLoaded();
      await dashboardPage.expectOnPage();
    },
  );

  test(
    'shows an error for a wrong password',
    { tag: '@regression' },
    async ({ loginPage, page }) => {
      const { email } = requireCredentials();

      await loginPage.login(email, buildPassword());

      await loginPage.expectError();
      await expect(page).toHaveURL(/\/login/);
    },
  );

  test(
    'user created via API can log in via UI',
    { tag: ['@smoke', '@regression', '@api'] },
    async ({ loginPage, page, testUser }) => {
      // `testUser` was just created through UserApi and is deleted after the test.
      await loginPage.login(testUser.email, testUser.password);

      const dashboard = new DashboardPage(page);
      await dashboard.waitForLoaded();
      await dashboard.expectLoggedInAs(testUser.name);
    },
  );
});
