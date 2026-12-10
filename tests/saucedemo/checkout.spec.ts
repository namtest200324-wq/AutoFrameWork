/**
 * SauceDemo checkout: TC05 (end-to-end happy path).
 */
import { test, expect } from '../../src/fixtures/saucedemo.fixture';
import { checkoutInfo, messages, products, TAX_RATE } from '../../src/data/saucedemo.data';
import { roundMoney } from '../../src/utils/helpers';

const cartProducts = [products.backpack, products.bikeLight];

test.describe('SauceDemo - Checkout', { tag: '@ui' }, () => {
  test(
    'TC05 - End-to-end checkout, happy path',
    { tag: ['@smoke', '@regression'] },
    async ({
      loggedInInventory: inventory,
      cartPage,
      checkoutInfoPage,
      checkoutOverviewPage,
      checkoutCompletePage,
    }) => {
      await test.step('add Backpack and Bike Light, open the cart', async () => {
        for (const product of cartProducts) {
          await inventory.addToCart(product);
        }
        await inventory.header.openCart();
        await cartPage.waitForLoaded();
      });

      await test.step('checkout step 1: enter checkout information', async () => {
        await cartPage.checkout();
        await checkoutInfoPage.expectOnPage();
        await checkoutInfoPage.fillInfo(checkoutInfo);
        await checkoutInfoPage.continue();
      });

      await test.step('checkout step 2: verify items, payment, shipping and totals', async () => {
        await checkoutOverviewPage.expectOnPage();
        await checkoutOverviewPage.cartItems.expectExactly(cartProducts);
        await expect(checkoutOverviewPage.paymentInfo).toHaveText(messages.paymentInfo);
        await expect(checkoutOverviewPage.shippingInfo).toHaveText(messages.shippingInfo);

        // Exact labels from the test case...
        await expect(checkoutOverviewPage.itemTotalLabel).toHaveText('Item total: $39.98');
        await expect(checkoutOverviewPage.taxLabel).toHaveText('Tax: $3.20');
        await expect(checkoutOverviewPage.totalLabel).toHaveText('Total: $43.18');

        // ...and the maths behind them, so a price change shows up clearly.
        const itemTotal = roundMoney(cartProducts.reduce((sum, product) => sum + product.price, 0));
        const tax = roundMoney(itemTotal * TAX_RATE);
        expect(await checkoutOverviewPage.getSummary()).toEqual({
          itemTotal,
          tax,
          total: roundMoney(itemTotal + tax),
        });
      });

      await test.step('finish: order confirmation', async () => {
        await checkoutOverviewPage.finish();
        await checkoutCompletePage.expectOnPage();
        await expect(checkoutCompletePage.completeHeader).toHaveText(messages.orderCompleteHeader);
        await expect(checkoutCompletePage.completeText).toContainText(messages.orderCompleteText);
        await checkoutCompletePage.header.expectCartCount(0);
      });

      await test.step('back to products', async () => {
        await checkoutCompletePage.backToProducts();
        await inventory.expectOnPage();
      });
    },
  );

  test(
    'TC06 - Checkout with missing first name shows validation error',
    { tag: '@regression' },
    async ({ loggedInInventory: inventory, cartPage, checkoutInfoPage, page }) => {
      await test.step('add Backpack and go to checkout', async () => {
        await inventory.addToCart(products.backpack);
        await inventory.header.openCart();
        await cartPage.waitForLoaded();
        await cartPage.checkout();
        await checkoutInfoPage.expectOnPage();
      });

      await test.step('continue with first name blank', async () => {
        await checkoutInfoPage.fillInfo({
          lastName: checkoutInfo.lastName,
          postalCode: checkoutInfo.postalCode,
        });
        await checkoutInfoPage.continue();
      });

      await test.step('validation error, still on step one, badge still 1', async () => {
        await checkoutInfoPage.expectError(messages.firstNameRequired);
        await checkoutInfoPage.expectOnPage();
        await expect(page).not.toHaveURL(/checkout-step-two\.html/);
        await checkoutInfoPage.header.expectCartCount(1);
      });
    },
  );
});
