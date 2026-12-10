/**
 * Header shown on every page after login: cart link and cart badge.
 * A component, not a page: page objects create it and expose it as `header`.
 */
import { expect, type Locator, type Page } from '@playwright/test';

export class HeaderComponent {
  static readonly ids = {
    cartLink: 'shopping-cart-link',
    cartBadge: 'shopping-cart-badge',
  } as const;

  constructor(private readonly page: Page) {}

  get cartLink(): Locator {
    return this.page.getByTestId(HeaderComponent.ids.cartLink);
  }

  get cartBadge(): Locator {
    return this.page.getByTestId(HeaderComponent.ids.cartBadge);
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /** Asserts the badge count. 0 means the badge is not shown at all. */
  async expectCartCount(count: number): Promise<void> {
    if (count === 0) {
      await expect(this.cartBadge).toBeHidden();
    } else {
      await expect(this.cartBadge).toHaveText(String(count));
    }
  }
}
