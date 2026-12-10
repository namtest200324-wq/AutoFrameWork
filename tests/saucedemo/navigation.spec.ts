/**
 * SauceDemo navigation & security: TC10 (cancel checkout, logout,
 * direct URL access blocked after logout).
 */
import { test, expect } from '../../src/fixtures/saucedemo.fixture';
import { INVENTORY_SIZE, messages, products, users } from '../../src/data/saucedemo.data';

const { backpack } = products;

test.describe('SauceDemo - Navigation & security', { tag: '@ui' }, () => {
  test(
    'TC10 - Cancel checkout and logout, direct URL access blocked',
    { tag: '@regression' },
    async ({ loggedInInventory: inventory, cartPage, checkoutInfoPage, sauceLoginPage, page }) => {
      await test.step('add Backpack and start checkout', async () => {
        await inventory.addToCart(backpack);
        await inventory.header.openCart();
        await cartPage.waitForLoaded();
        await cartPage.checkout();
        await checkoutInfoPage.expectOnPage();
      });

      await test.step('cancel checkout: back on cart, Backpack still there', async () => {
        await checkoutInfoPage.cancel();
        await cartPage.expectOnPage();
        await cartPage.cartItems.expectExactly([backpack]);
      });

      await test.step('Continue Shopping returns to inventory', async () => {
        await cartPage.continueShopping();
        await inventory.expectOnPage();
      });

      await test.step('logout: login page with the login form', async () => {
        await inventory.header.logout();
        await sauceLoginPage.expectOnPage();
        await expect(sauceLoginPage.usernameInput).toBeVisible();
        await expect(sauceLoginPage.passwordInput).toBeVisible();
        await expect(sauceLoginPage.loginButton).toBeVisible();
      });

      await test.step('direct URL to inventory is blocked after logout', async () => {
        await page.goto('/inventory.html');
        await sauceLoginPage.expectOnPage();
        await sauceLoginPage.expectError(messages.inventoryRequiresLogin);
        await expect(inventory.items).toHaveCount(0);
      });
    },
  );

  test(
    'TC10 - Cart is cleared after logout',
    {
      tag: '@regression',
      annotation: {
        type: 'known issue',
        description:
          'Expected by TC10, but SauceDemo keeps the cart (localStorage) after logout: ' +
          'logging back in still shows the item. Marked test.fail(): Playwright reports ' +
          'it if the site starts clearing the cart on logout.',
      },
    },
    async ({ loggedInInventory: inventory, sauceLoginPage }) => {
      test.fail();
      await inventory.addToCart(backpack);
      await inventory.header.expectCartCount(1);

      await inventory.header.logout();
      await sauceLoginPage.expectOnPage();
      await sauceLoginPage.login(users.standard);
      await inventory.expectOnPage();
      // Wait for the product list to render before judging the cart, otherwise
      // "badge hidden" could pass just because the page is not drawn yet.
      await inventory.waitForLoaded();
      await expect(inventory.items).toHaveCount(INVENTORY_SIZE);

      // A cleared cart shows "Add to cart" for Backpack again and no badge.
      await expect(inventory.addToCartButton(backpack)).toBeVisible({ timeout: 3_000 });
      await inventory.header.expectCartCount(0);
    },
  );
});
