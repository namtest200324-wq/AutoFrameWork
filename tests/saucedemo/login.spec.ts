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
});
