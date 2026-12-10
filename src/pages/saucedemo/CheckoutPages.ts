/**
 * SauceDemo checkout flow, one class per step:
 *   CheckoutInfoPage      /checkout-step-one.html  (name + zip)
 *   CheckoutOverviewPage  /checkout-step-two.html  (items, payment, totals)
 *   CheckoutCompletePage  /checkout-complete.html  (confirmation)
 */
import { expect, type Locator } from '@playwright/test';
import type { CheckoutInfo } from '../../data/saucedemo.data';
import { parseMoney } from '../../utils/helpers';
import { BasePage } from '../BasePage';
import { HeaderComponent } from './HeaderComponent';
import { CartItemList } from './SauceCartPage';

export class CheckoutInfoPage extends BasePage {
  protected readonly path = '/checkout-step-one.html';

  static readonly ids = {
    firstName: 'firstName',
    lastName: 'lastName',
    postalCode: 'postalCode',
    continue: 'continue',
    cancel: 'cancel',
    error: 'error',
  } as const;

  readonly header = new HeaderComponent(this.page);

  get error(): Locator {
    return this.page.getByTestId(CheckoutInfoPage.ids.error);
  }

  async waitForLoaded(): Promise<void> {
    await this.waitForVisible(CheckoutInfoPage.ids.firstName);
  }

  /** Fills the given fields. A field left out stays blank. */
  async fillInfo(info: Partial<CheckoutInfo>): Promise<void> {
    if (info.firstName !== undefined) {
      await this.fill(CheckoutInfoPage.ids.firstName, info.firstName);
    }
    if (info.lastName !== undefined) {
      await this.fill(CheckoutInfoPage.ids.lastName, info.lastName);
    }
    if (info.postalCode !== undefined) {
      await this.fill(CheckoutInfoPage.ids.postalCode, info.postalCode);
    }
  }

  async continue(): Promise<void> {
    await this.click(CheckoutInfoPage.ids.continue);
  }

  async cancel(): Promise<void> {
    await this.click(CheckoutInfoPage.ids.cancel);
  }

  async expectError(text: string): Promise<void> {
    await expect(this.error).toBeVisible();
    await expect(this.error).toHaveText(text);
  }
}

export interface OrderSummary {
  itemTotal: number;
  tax: number;
  total: number;
}

export class CheckoutOverviewPage extends BasePage {
  protected readonly path = '/checkout-step-two.html';

  static readonly ids = {
    paymentInfo: 'payment-info-value',
    shippingInfo: 'shipping-info-value',
    itemTotal: 'subtotal-label',
    tax: 'tax-label',
    total: 'total-label',
    finish: 'finish',
    cancel: 'cancel',
  } as const;

  readonly header = new HeaderComponent(this.page);
  readonly cartItems = new CartItemList(this.page);

  get paymentInfo(): Locator {
    return this.page.getByTestId(CheckoutOverviewPage.ids.paymentInfo);
  }

  get shippingInfo(): Locator {
    return this.page.getByTestId(CheckoutOverviewPage.ids.shippingInfo);
  }

  get itemTotalLabel(): Locator {
    return this.page.getByTestId(CheckoutOverviewPage.ids.itemTotal);
  }

  get taxLabel(): Locator {
    return this.page.getByTestId(CheckoutOverviewPage.ids.tax);
  }

  get totalLabel(): Locator {
    return this.page.getByTestId(CheckoutOverviewPage.ids.total);
  }

  async waitForLoaded(): Promise<void> {
    await this.waitForVisible(CheckoutOverviewPage.ids.finish);
  }

  /** Reads "Item total: $39.98", "Tax: $3.20", "Total: $43.18" as numbers. */
  async getSummary(): Promise<OrderSummary> {
    return {
      itemTotal: parseMoney(await this.getText(this.itemTotalLabel)),
      tax: parseMoney(await this.getText(this.taxLabel)),
      total: parseMoney(await this.getText(this.totalLabel)),
    };
  }

  async finish(): Promise<void> {
    await this.click(CheckoutOverviewPage.ids.finish);
  }
}

export class CheckoutCompletePage extends BasePage {
  protected readonly path = '/checkout-complete.html';

  static readonly ids = {
    header: 'complete-header',
    text: 'complete-text',
    backToProducts: 'back-to-products',
  } as const;

  readonly header = new HeaderComponent(this.page);

  get completeHeader(): Locator {
    return this.page.getByTestId(CheckoutCompletePage.ids.header);
  }

  get completeText(): Locator {
    return this.page.getByTestId(CheckoutCompletePage.ids.text);
  }

  async waitForLoaded(): Promise<void> {
    await expect(this.completeHeader).toBeVisible();
  }

  async backToProducts(): Promise<void> {
    await this.click(CheckoutCompletePage.ids.backToProducts);
  }
}
