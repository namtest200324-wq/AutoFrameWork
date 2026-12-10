/**
 * Fixtures for the SauceDemo suite (tests/saucedemo).
 *
 *   import { test, expect } from '../../src/fixtures/saucedemo.fixture';
 *
 *   sauceLoginPage, inventoryPage, cartPage,
 *   checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage
 *                     Page objects bound to the test's page.
 *   loggedInInventory Precondition "logged in as standard_user, on the
 *                     Inventory page": logs in through the UI and returns
 *                     the InventoryPage.
 *
 * SauceDemo keeps its cart in the browser (localStorage), and every test
 * gets a new browser context, so tests are isolated and need no cleanup.
 */
import { test as base, expect } from './base.fixture';
import { users } from '../data/saucedemo.data';
import { SauceLoginPage } from '../pages/saucedemo/SauceLoginPage';
import { InventoryPage } from '../pages/saucedemo/InventoryPage';
import { SauceCartPage } from '../pages/saucedemo/SauceCartPage';
import {
  CheckoutCompletePage,
  CheckoutInfoPage,
  CheckoutOverviewPage,
} from '../pages/saucedemo/CheckoutPages';

interface SauceDemoFixtures {
  sauceLoginPage: SauceLoginPage;
  inventoryPage: InventoryPage;
  cartPage: SauceCartPage;
  checkoutInfoPage: CheckoutInfoPage;
  checkoutOverviewPage: CheckoutOverviewPage;
  checkoutCompletePage: CheckoutCompletePage;
  loggedInInventory: InventoryPage;
}

export const test = base.extend<SauceDemoFixtures>({
  sauceLoginPage: async ({ page }, use) => {
    await use(new SauceLoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new SauceCartPage(page));
  },
  checkoutInfoPage: async ({ page }, use) => {
    await use(new CheckoutInfoPage(page));
  },
  checkoutOverviewPage: async ({ page }, use) => {
    await use(new CheckoutOverviewPage(page));
  },
  checkoutCompletePage: async ({ page }, use) => {
    await use(new CheckoutCompletePage(page));
  },

  loggedInInventory: async ({ sauceLoginPage, inventoryPage }, use) => {
    await sauceLoginPage.goto();
    await sauceLoginPage.login(users.standard);
    await inventoryPage.expectOnPage();
    await inventoryPage.waitForLoaded();
    await use(inventoryPage);
  },
});

export { expect };
