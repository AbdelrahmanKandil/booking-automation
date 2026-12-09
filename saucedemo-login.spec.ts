import { test as baseTest, expect, type Page, type Locator } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'https://www.saucedemo.com';

abstract class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  protected async navigateTo(path: string): Promise<void> {
    const base = BASE_URL.replace(/\/+$/, '');
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    await this.page.goto(`${base}${normalizedPath}`);
  }

  protected getBaseUrlWithoutTrailingSlash(): string {
    return BASE_URL.replace(/\/+$/, '');
  }

  protected escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorBanner: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    // LOCATOR: verify against the real page
    this.errorBanner = page.locator('[data-test="error"]');
  }

  async goto(): Promise<void> {
    await this.navigateTo('/');
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async expectLoginPageUrl(): Promise<void> {
    await expect(this.page).toHaveURL(
      new RegExp(`^${this.escapeRegExp(this.getBaseUrlWithoutTrailingSlash())}/?$`),
    );
  }

  async expectErrorMessage(expectedError: string): Promise<void> {
    await expect(this.errorBanner).toBeVisible();
    await expect(this.errorBanner).toHaveText(expectedError);
  }

  async expectLoginButtonVisibleAndEnabled(): Promise<void> {
    await expect(this.loginButton).toBeVisible();
    await expect(this.loginButton).toBeEnabled();
  }

  async expectLoginFormVisible(): Promise<void> {
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }

  async expectCredentialsEmpty(): Promise<void> {
    await expect(this.usernameInput).toHaveValue('');
    await expect(this.passwordInput).toHaveValue('');
  }
}

class InventoryPage extends BasePage {
  readonly productsHeading: Locator;
  readonly productCards: Locator;
  readonly addToCartButtons: Locator;
  readonly menuButton: Locator;
  readonly logoutLink: Locator;
  readonly errorBanner: Locator;

  constructor(page: Page) {
    super(page);
    this.productsHeading = page.getByText('Products', { exact: true });
    // LOCATOR: verify against the real page
    this.productCards = page.locator('[data-test="inventory-item"], .inventory_item');
    this.addToCartButtons = page.getByRole('button', { name: /add to cart/i });
    // LOCATOR: verify against the real page
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutLink = page.getByRole('link', { name: 'Logout' });
    // LOCATOR: verify against the real page
    this.errorBanner = page.locator('[data-test="error"]');
  }

  async expectOnInventoryPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/inventory\.html$/);
  }

  async expectProductsHeading(): Promise<void> {
    await expect(this.productsHeading).toBeVisible();
    await expect(this.productsHeading).toHaveText('Products');
  }

  async expectProductsHeadingNotVisible(): Promise<void> {
    await expect(this.productsHeading).toBeHidden();
  }

  async expectProductCardCount(expectedCount: number): Promise<void> {
    await expect(this.productCards).toHaveCount(expectedCount);
  }

  async expectAddToCartButtonCount(expectedCount: number): Promise<void> {
    await expect(this.addToCartButtons).toHaveCount(expectedCount);
  }

  async expectProductVisible(productName: string, productPrice: string): Promise<void> {
    await expect(this.page.getByText(productName, { exact: true })).toBeVisible();
    await expect(this.page.getByText(productPrice, { exact: true })).toBeVisible();
  }

  async expectProductCardsNotDisplayed(): Promise<void> {
    await expect(this.productCards).toHaveCount(0);
  }

  async expectNoErrorMessage(): Promise<void> {
    await expect(this.errorBanner).toBeHidden();
  }

  async openMenu(): Promise<void> {
    await expect(this.menuButton).toBeVisible();
    await this.menuButton.click();
    await expect(this.logoutLink).toBeVisible();
  }

  async clickLogout(): Promise<void> {
    await this.logoutLink.click();
  }

  async logout(): Promise<void> {
    await this.openMenu();
    await this.clickLogout();
  }
}

interface Fixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
}

const test = baseTest.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

test.use({ screenshot: 'only-on-failure', trace: 'retain-on-failure' });

interface ValidLoginCase {
  id: string;
  title: string;
  username: string;
  password: string;
  expectedProductName?: string;
  expectedProductPrice?: string;
}

interface InvalidLoginCase {
  id: string;
  title: string;
  username: string;
  password: string;
  expectedError: string;
}

const ERROR_MISMATCH =
  'Epic sadface: Username and password do not match any user in this service';
const ERROR_LOCKED_OUT = 'Epic sadface: Sorry, this user has been locked out.';

const validLoginCases: ValidLoginCase[] = [
  {
    id: 'TC_001',
    title: 'Valid standard_user login redirects to inventory page with 6 products',
    username: 'standard_user',
    password: 'secret_sauce',
    expectedProductName: 'Sauce Labs Backpack',
    expectedProductPrice: '$29.99',
  },
  {
    id: 'TC_006',
    title: 'Valid problem_user login redirects to inventory page with products',
    username: 'problem_user',
    password: 'secret_sauce',
  },
];

const invalidLoginCases: InvalidLoginCase[] = [
  {
    id: 'TC_002',
    title: 'Wrong password shows mismatch error and remains on login page',
    username: 'standard_user',
    password: 'WrongPassword123',
    expectedError: ERROR_MISMATCH,
  },
  {
    id: 'TC_003',
    title: 'Wrong username shows mismatch error and remains on login page',
    username: 'invalid_user',
    password: 'secret_sauce',
    expectedError: ERROR_MISMATCH,
  },
  {
    id: 'TC_004',
    title: 'Locked out user with correct password shows locked out error',
    username: 'locked_out_user',
    password: 'secret_sauce',
    expectedError: ERROR_LOCKED_OUT,
  },
];

test.describe('SauceDemo login', () => {
  for (const testCase of validLoginCases) {
    test(`${testCase.id}: ${testCase.title}`, async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();
      await loginPage.login(testCase.username, testCase.password);

      await inventoryPage.expectOnInventoryPage();
      await inventoryPage.expectProductsHeading();
      await inventoryPage.expectProductCardCount(6);
      await inventoryPage.expectAddToCartButtonCount(6);
      await inventoryPage.expectNoErrorMessage();

      if (testCase.expectedProductName && testCase.expectedProductPrice) {
        await inventoryPage.expectProductVisible(
          testCase.expectedProductName,
          testCase.expectedProductPrice,
        );
      }
    });
  }

  for (const testCase of invalidLoginCases) {
    test(`${testCase.id}: ${testCase.title}`, async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();
      await loginPage.login(testCase.username, testCase.password);

      await loginPage.expectErrorMessage(testCase.expectedError);
      await loginPage.expectLoginPageUrl();
      await inventoryPage.expectProductsHeadingNotVisible();
      await inventoryPage.expectProductCardsNotDisplayed();
      await loginPage.expectLoginButtonVisibleAndEnabled();
    });
  }

  test('TC_005: Logged in user logs out and returns to login page', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.goto();
    await loginPage.login('standard_user', 'secret_sauce');

    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.expectProductsHeading();

    await inventoryPage.logout();

    await loginPage.expectLoginPageUrl();
    await loginPage.expectLoginFormVisible();
    await loginPage.expectCredentialsEmpty();
    await inventoryPage.expectProductCardsNotDisplayed();
    await inventoryPage.expectProductsHeadingNotVisible();
  });
});