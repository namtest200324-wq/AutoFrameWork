/**
 * SauceDemo cart page (/cart.html).
 * The checkout overview page shows the same item list, so it reuses
 * `CartItemList` from here.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import type { SauceProduct } from '../../data/saucedemo.data';
import { BasePage } from '../BasePage';
import { HeaderComponent } from './HeaderComponent';

/** The list of cart lines (cart page and checkout overview). */
export class CartItemList {
  static readonly ids = {
    item: 'inventory-item',
    name: 'inventory-item-name',
    price: 'inventory-item-price',
    quantity: 'item-quantity',
  } as const;

  constructor(private readonly page: Page) {}

  get items(): Locator {
    return this.page.getByTestId(CartItemList.ids.item);
  }

  item(product: SauceProduct): Locator {
    return this.items.filter({
      has: this.page.getByTestId(CartItemList.ids.name).getByText(product.name, { exact: true }),
    });
  }

  /** Asserts the list holds exactly these products, in this order, with quantity 1 each. */
  async expectExactly(expected: readonly SauceProduct[]): Promise<void> {
    await expect(this.items).toHaveCount(expected.length);
    await expect(this.items.getByTestId(CartItemList.ids.name)).toHaveText(
      expected.map((product) => product.name),
    );
    await expect(this.items.getByTestId(CartItemList.ids.price)).toHaveText(
      expected.map((product) => `$${product.price.toFixed(2)}`),
    );
    await expect(this.items.getByTestId(CartItemList.ids.quantity)).toHaveText(
      expected.map(() => '1'),
    );
  }
}

export class SauceCartPage extends BasePage {
  protected readonly path = '/cart.html';

  static readonly ids = {
    title: 'title',
    checkout: 'checkout',
    continueShopping: 'continue-shopping',
  } as const;

  readonly header = new HeaderComponent(this.page);
  readonly cartItems = new CartItemList(this.page);

  get heading(): Locator {
    return this.page.getByTestId(SauceCartPage.ids.title);
  }

  async waitForLoaded(): Promise<void> {
    await expect(this.heading).toHaveText('Your Cart');
  }

  removeButton(product: SauceProduct): Locator {
    return this.page.getByTestId(`remove-${product.slug}`);
  }

  async remove(product: SauceProduct): Promise<void> {
    await this.click(this.removeButton(product));
  }

  get continueShoppingButton(): Locator {
    return this.page.getByTestId(SauceCartPage.ids.continueShopping);
  }

  async checkout(): Promise<void> {
    await this.click(SauceCartPage.ids.checkout);
  }

  async continueShopping(): Promise<void> {
    await this.click(this.continueShoppingButton);
  }
}
