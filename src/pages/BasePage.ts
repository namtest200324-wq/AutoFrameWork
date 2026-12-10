/**
 * BasePage: shared behaviour for every page object.
 *
 * Rules for page classes (keep them, they keep tests stable):
 *   - Locate elements by test id first (page.getByTestId), then by role/label.
 *     Never use XPath or long CSS chains.
 *   - No URLs, credentials or test data in page classes: paths are relative
 *     to BASE_URL, and data comes from the test.
 *   - No fixed waits (waitForTimeout / sleep). Locators auto-wait and
 *     expect() auto-retries.
 *
 * The helpers below accept either a Locator or a test-id string, so
 *   await this.click('login-submit')
 * is the same as
 *   await this.click(this.page.getByTestId('login-submit'))
 */
import { expect, type Locator, type Page } from '@playwright/test';

export type Target = Locator | string;

export interface GotoOptions {
  /** Query string appended to the page path. */
  query?: Record<string, string>;
}

export abstract class BasePage {
  /** Path relative to BASE_URL, e.g. '/login'. */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /** Opens this page and waits until it is ready to use. */
  async goto(options: GotoOptions = {}): Promise<void> {
    const query = options.query ? `?${new URLSearchParams(options.query).toString()}` : '';
    await this.page.goto(`${this.path}${query}`);
    await this.waitForLoaded();
  }

  /**
   * Waits for the element that proves the page is ready.
   * Each page overrides this with its own "ready" signal.
   */
  abstract waitForLoaded(): Promise<void>;

  /** Turns a test id or locator into a locator. */
  protected locate(target: Target): Locator {
    return typeof target === 'string' ? this.page.getByTestId(target) : target;
  }

  async click(target: Target): Promise<void> {
    await this.locate(target).click();
  }

  /** Clears the field and types the value. */
  async fill(target: Target, value: string): Promise<void> {
    await this.locate(target).fill(value);
  }

  /**
   * Waits until the element is visible. Uses expect() so it retries and
   * produces a clear failure message. Pass a timeout only for slow pages.
   */
  async waitForVisible(target: Target, timeout?: number): Promise<void> {
    await expect(this.locate(target)).toBeVisible(timeout === undefined ? {} : { timeout });
  }

  /** Visible text of the element, trimmed. */
  async getText(target: Target): Promise<string> {
    return (await this.locate(target).innerText()).trim();
  }

  /** Current page title. */
  title(): Promise<string> {
    return this.page.title();
  }

  /** Asserts the browser is on this page (path match, ignores query/hash). */
  async expectOnPage(timeout?: number): Promise<void> {
    const escaped = this.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await expect(this.page).toHaveURL(
      new RegExp(`${escaped}(?:[?#].*)?$`),
      timeout === undefined ? {} : { timeout },
    );
  }
}
