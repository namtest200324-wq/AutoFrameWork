/**
 * SauceDemo login: TC01 (valid login) and TC02 (locked-out user).
 */
import { test, expect } from '../../src/fixtures/saucedemo.fixture';
import { INVENTORY_SIZE, messages, users } from '../../src/data/saucedemo.data';

test.describe('SauceDemo - Login', { tag: '@ui' }, () => {
  test.beforeEach(async ({ sauceLoginPage }) => {
    // Precondition: on the login page, logged out (every test has a new browser context).
    await sauceLoginPage.goto();
  });

  test(
    'TC01 - Valid login',
    { tag: ['@smoke', '@regression'] },
    async ({ sauceLoginPage, inventoryPage }) => {
      await sauceLoginPage.login(users.standard);

      await inventoryPage.expectOnPage();
      await expect(inventoryPage.heading).toHaveText('Products');
      await expect(inventoryPage.items).toHaveCount(INVENTORY_SIZE);
      await expect(inventoryPage.header.cartLink).toBeVisible();
    },
  );

  test(
    'TC02 - Login with locked out user shows error',
    { tag: '@regression' },
    async ({ sauceLoginPage, page }) => {
      await sauceLoginPage.login(users.lockedOut);

      await test.step('user stays on the login page', async () => {
        await sauceLoginPage.expectOnPage();
        await expect(page).not.toHaveURL(/inventory\.html/);
      });

      await test.step('locked-out error is shown', async () => {
        await sauceLoginPage.expectError(messages.lockedOut);
      });

      await test.step('error can be closed with the X button', async () => {
        await sauceLoginPage.closeError();
        await expect(sauceLoginPage.error).toBeHidden();
      });
    },
  );

  test(
    'TC07 - Login with wrong password shows error',
    { tag: '@regression' },
    async ({ sauceLoginPage, page }) => {
      await sauceLoginPage.login(users.wrongPassword);

      await sauceLoginPage.expectOnPage();
      await expect(page).not.toHaveURL(/inventory\.html/);
      await sauceLoginPage.expectError(messages.wrongCredentials);
      await expect(sauceLoginPage.usernameInput).toHaveValue(users.wrongPassword.username);
    },
  );

  test(
    'TC07 - Password field is cleared after a failed login',
    {
      tag: '@regression',
      annotation: {
        type: 'known issue',
        description:
          'Expected by TC07, but SauceDemo keeps the typed password after a failed login. ' +
          'Marked test.fail(): Playwright reports it if the site starts clearing the field.',
      },
    },
    async ({ sauceLoginPage }) => {
      test.fail();
      await sauceLoginPage.login(users.wrongPassword);
      await sauceLoginPage.expectError(messages.wrongCredentials);

      await expect(sauceLoginPage.passwordInput).toHaveValue('', { timeout: 2_000 });
    },
  );

  test(
    'TC08 - Login with empty username and empty password',
    { tag: '@regression' },
    async ({ sauceLoginPage, page }) => {
      await test.step('empty form: username is required', async () => {
        await sauceLoginPage.submitLogin({});
        await sauceLoginPage.expectError(messages.usernameRequired);
        await sauceLoginPage.expectOnPage();
        await expect(page).not.toHaveURL(/inventory\.html/);
      });

      await test.step('username only: password is required', async () => {
        await sauceLoginPage.submitLogin({ username: users.standard.username });
        await sauceLoginPage.expectError(messages.passwordRequired);
        await sauceLoginPage.expectOnPage();
        await expect(page).not.toHaveURL(/inventory\.html/);
      });
    },
  );
});
