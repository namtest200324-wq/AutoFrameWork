/**
 * Dashboard UI tests. Every test starts already logged in (authenticatedPage),
 * so no time is spent on the login form.
 */
import { test, expect } from '../../src/fixtures/base.fixture';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { LoginPage } from '../../src/pages/LoginPage';

test.describe('Dashboard', { tag: '@ui' }, () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ authenticatedPage }) => {
    dashboard = new DashboardPage(authenticatedPage);
    await dashboard.goto();
  });

  test('shows the welcome message and navigation', { tag: ['@smoke', '@regression'] }, async () => {
    await expect(dashboard.welcomeMessage).toBeVisible();
    await expect(dashboard.navigation).toBeVisible();
  });

  test('user can log out', { tag: '@regression' }, async ({ authenticatedPage }) => {
    await dashboard.logout();

    await new LoginPage(authenticatedPage).waitForLoaded();
    await expect(authenticatedPage).toHaveURL(/\/login/);
  });
});
