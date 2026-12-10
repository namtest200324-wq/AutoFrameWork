/**
 * SauceDemo sorting: TC04 (price low to high).
 */
import { test, expect } from '../../src/fixtures/saucedemo.fixture';
import { priceLowToHighOrder } from '../../src/data/saucedemo.data';
import { SORT_OPTIONS } from '../../src/pages/saucedemo/InventoryPage';

test.describe('SauceDemo - Sorting', { tag: '@ui' }, () => {
  test(
    'TC04 - Sort products by price low to high',
    { tag: '@regression' },
    async ({ loggedInInventory: inventory }) => {
      await inventory.sortBy(SORT_OPTIONS.priceLowToHigh);

      await test.step('products are in the expected order', async () => {
        // Web-first assertion: retries until the list re-renders in this order.
        await expect(inventory.items.getByTestId('inventory-item-name')).toHaveText(
          priceLowToHighOrder.map((product) => product.name),
        );
      });

      await test.step('prices match and are ascending', async () => {
        const listed = await inventory.getListedProducts();
        const prices = listed.map((product) => product.price);

        expect(prices).toEqual(priceLowToHighOrder.map((product) => product.price));
        expect(prices).toEqual([...prices].sort((a, b) => a - b));
      });
    },
  );
});
