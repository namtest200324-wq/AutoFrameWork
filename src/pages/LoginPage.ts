/**
 * LoginPage: the sign-in screen.
 *
 * TODO (your app): update `path` and the test ids in `ids` to match your
 * markup, e.g. <input data-testid="login-email" />.
 */
import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = '/login';

  /** All test ids for this page, in one place. */
  static readonly ids = {
    form: 'login-form',
    email: 'login-email',
    password: 'login-password',
    submit: 'login-submit',
    error: 'login-error',
  } as const;

  get emailInput(): Locator {
    return this.page.getByTestId(LoginPage.ids.email);
  }

  get passwordInput(): Locator {
    return this.page.getByTestId(LoginPage.ids.password);
  }

  get submitButton(): Locator {
    return this.page.getByTestId(LoginPage.ids.submit);
  }

  get errorMessage(): Locator {
    return this.page.getByTestId(LoginPage.ids.error);
  }

  async waitForLoaded(): Promise<void> {
    await this.waitForVisible(this.emailInput);
  }

  /** Fills the form and submits. Does not assert the outcome. */
  async login(email: string, password: string): Promise<void> {
    await this.fill(this.emailInput, email);
    await this.fill(this.passwordInput, password);
    await this.click(this.submitButton);
  }

  /** Asserts a login error is shown, optionally with specific text. */
  async expectError(text?: string | RegExp): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    if (text !== undefined) {
      await expect(this.errorMessage).toContainText(text);
    }
  }
}
