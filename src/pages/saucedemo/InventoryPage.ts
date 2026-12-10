/**
 * SauceDemo inventory (product list) page.
 */
import type { Locator } from '@playwright/test';
import type { SauceProduct } from '../../data/saucedemo.data';
import { parseMoney } from '../../utils/helpers';
import { BasePage } from '../BasePage';
import { HeaderComponent } from './HeaderComponent';

/** Values of the sort dropdown options. */
export const SORT_OPTIONS = {
  nameAsc: 'az',
  nameDesc: 'za',
  priceLowToHigh: 'lohi',
  priceHighToLow: 'hilo',
} as const;
export type SortOption = (typeof SORT_OPTIONS)[keyof typeof SORT_OPTIONS];

export interface ListedProduct {
  name: string;
  price: number;
}

export class InventoryPage extends BasePage {
  protected readonly path = '/inventory.html';

  static readonly ids = {
    title: 'title',
    item: 'inventory-item',
    itemName: 'inventory-item-name',
    itemPrice: 'inventory-item-price',
    sort: 'product-sort-container',
  } as const;

  readonly header = new HeaderComponent(this.page);

  get heading(): Locator {
    return this.page.getByTestId(InventoryPage.ids.title);
  }

  get items(): Locator {
    return this.page.getByTestId(InventoryPage.ids.item);
  }

  get sortDropdown(): Locator {
    return this.page.getByTestId(InventoryPage.ids.sort);
  }

  async waitForLoaded(): Promise<void> {
    await this.waitForVisible(this.heading);
  }

  addToCartButton(product: SauceProduct): Locator {
    return this.page.getByTestId(`add-to-cart-${product.slug}`);
  }

  removeButton(product: SauceProduct): Locator {
    return this.page.getByTestId(`remove-${product.slug}`);
  }

  async addToCart(product: SauceProduct): Promise<void> {
    await this.click(this.addToCartButton(product));
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortDropdown.selectOption(option);
  }

  /** Names and prices of all listed products, in display order. */
  async getListedProducts(): Promise<ListedProduct[]> {
    const names = await this.items.getByTestId(InventoryPage.ids.itemName).allInnerTexts();
    const prices = await this.items.getByTestId(InventoryPage.ids.itemPrice).allInnerTexts();
    return names.map((name, index) => ({
      name: name.trim(),
      price: parseMoney(prices[index] ?? ''),
    }));
  }
}
