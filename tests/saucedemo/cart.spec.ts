/**
 * SauceDemo cart: TC03 (add multiple items, verify cart, remove one).
 */
import { test, expect } from '../../src/fixtures/saucedemo.fixture';
import { products } from '../../src/data/saucedemo.data';

const { backpack, bikeLight } = products;

test.describe('SauceDemo - Cart', { tag: '@ui' }, () => {
  test(
    'TC03 - Add multiple items to cart and verify cart',
    { tag: '@regression' },
    async ({ loggedInInventory: inventory, cartPage }) => {
      await test.step('add Backpack and Bike Light', async () => {
        await inventory.addToCart(backpack);
        await inventory.addToCart(bikeLight);
      });

      await test.step('badge shows 2 and both buttons change to "Remove"', async () => {
        await inventory.header.expectCartCount(2);
        for (const product of [backpack, bikeLight]) {
          await expect(inventory.removeButton(product)).toHaveText('Remove');
          await expect(inventory.addToCartButton(product)).toBeHidden();
        }
      });

      await test.step('cart contains exactly the 2 items', async () => {
        await inventory.header.openCart();
        await cartPage.expectOnPage();
        await cartPage.waitForLoaded();
        await cartPage.cartItems.expectExactly([backpack, bikeLight]);
      });

      await test.step('removing Bike Light leaves only Backpack', async () => {
        await cartPage.remove(bikeLight);
        await cartPage.header.expectCartCount(1);
        await cartPage.cartItems.expectExactly([backpack]);
      });
    },
  );
});
