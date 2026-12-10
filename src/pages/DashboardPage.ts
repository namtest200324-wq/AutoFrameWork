/**
 * DashboardPage: the landing page after login.
 *
 * Dashboards are often the slowest page (many API calls), so this is the
 * one place we raise the timeout, using env.slowTimeout. Everything else
 * keeps the default expect() timeout.
 *
 * TODO (your app): update `path` and the test ids in `ids`.
 */
import { expect, type Locator } from '@playwright/test';
import { env } from '../config/env';
import { BasePage } from './BasePage';

export class DashboardPage extends BasePage {
  protected readonly path = '/dashboard';

  static readonly ids = {
    root: 'dashboard',
    welcome: 'dashboard-welcome',
    userMenu: 'user-menu',
    logout: 'logout-button',
    navigation: 'main-nav',
  } as const;

  get root(): Locator {
    return this.page.getByTestId(DashboardPage.ids.root);
  }

  get welcomeMessage(): Locator {
    return this.page.getByTestId(DashboardPage.ids.welcome);
  }

  get userMenu(): Locator {
    return this.page.getByTestId(DashboardPage.ids.userMenu);
  }

  get logoutButton(): Locator {
    return this.page.getByTestId(DashboardPage.ids.logout);
  }

  get navigation(): Locator {
    return this.page.getByTestId(DashboardPage.ids.navigation);
  }

  /** Slow page: allow env.slowTimeout for the first render only. */
  async waitForLoaded(): Promise<void> {
    await this.waitForVisible(this.root, env.slowTimeout);
  }

  async getWelcomeText(): Promise<string> {
    return this.getText(this.welcomeMessage);
  }

  /** Asserts the dashboard greets the given user (name or email). */
  async expectLoggedInAs(nameOrEmail: string): Promise<void> {
    await this.expectOnPage(env.slowTimeout);
    await expect(this.welcomeMessage).toContainText(nameOrEmail, { timeout: env.slowTimeout });
  }

  async logout(): Promise<void> {
    await this.click(this.userMenu);
    await this.click(this.logoutButton);
  }
}
