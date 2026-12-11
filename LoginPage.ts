import { Page, Locator } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('[data-test="login-button"]');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async goto() {
    const baseUrl = process.env.BASE_URL ?? 'https://www.saucedemo.com';
    await this.page.goto(baseUrl);
  }

  async login(username: string, password: string) {
    if (username !== '') {
      await this.usernameInput.fill(username);
    }
    if (password !== '') {
      await this.passwordInput.fill(password);
    }
    await this.loginButton.click();
  }

  async getPasswordType(): Promise<string | null> {
    return await this.passwordInput.getAttribute('type');
  }
}