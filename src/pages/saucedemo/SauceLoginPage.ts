/**
 * SauceDemo login page (the site root, "/").
 */
import { expect, type Locator } from '@playwright/test';
import type { SauceUser } from '../../data/saucedemo.data';
import { BasePage } from '../BasePage';

export class SauceLoginPage extends BasePage {
  protected readonly path = '/';

  static readonly ids = {
    username: 'username',
    password: 'password',
    loginButton: 'login-button',
    error: 'error',
    errorClose: 'error-button',
  } as const;

  get usernameInput(): Locator {
    return this.page.getByTestId(SauceLoginPage.ids.username);
  }

  get passwordInput(): Locator {
    return this.page.getByTestId(SauceLoginPage.ids.password);
  }

  get loginButton(): Locator {
    return this.page.getByTestId(SauceLoginPage.ids.loginButton);
  }

  get error(): Locator {
    return this.page.getByTestId(SauceLoginPage.ids.error);
  }

  get errorCloseButton(): Locator {
    return this.page.getByTestId(SauceLoginPage.ids.errorClose);
  }

  async waitForLoaded(): Promise<void> {
    await this.waitForVisible(this.loginButton);
  }

  /** Fills the form and clicks Login. Does not assert the outcome. */
  async login(user: SauceUser): Promise<void> {
    await this.fill(this.usernameInput, user.username);
    await this.fill(this.passwordInput, user.password);
    await this.submit();
  }

  /**
   * Fills only the given fields (others are left as they are) and clicks
   * Login. Use for validation tests, e.g. submitLogin({}) for an empty form.
   */
  async submitLogin(fields: Partial<SauceUser>): Promise<void> {
    if (fields.username !== undefined) await this.fill(this.usernameInput, fields.username);
    if (fields.password !== undefined) await this.fill(this.passwordInput, fields.password);
    await this.submit();
  }

  async submit(): Promise<void> {
    await this.click(this.loginButton);
  }

  async expectError(text: string): Promise<void> {
    await expect(this.error).toBeVisible();
    await expect(this.error).toHaveText(text);
  }

  async closeError(): Promise<void> {
    await this.click(this.errorCloseButton);
  }
}
