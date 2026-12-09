import { test as base, expect, selectors, type Locator, type Page } from '@playwright/test';

selectors.setTestIdAttribute('data-test');

const BASE_URL = 'https://www.saucedemo.com/';
const INVENTORY_URL = 'https://www.saucedemo.com/inventory.html';
const MISMATCH_ERROR = 'Epic sadface: Username and password do not match any user in this service';
const LOCKED_OUT_ERROR = 'Epic sadface: Sorry, this user has been locked out.';

interface ValidLoginCase {
  id: string;
  title: string;
  username: string;
  password: string;
  expectedUrl: string;
  expectedHeading: string;
  expectedProductCount: number;
  expectedProductName?: string;
  expectedProductPrice?: string;
  verifyProductDetails: boolean;
}

interface InvalidLoginCase {
  id: string;
  title: string;
  username: string;
  password: string;
  expectedError: string;
  verifyLoginButtonVisibleAndEnabled: boolean;
}

const validLoginCases: ValidLoginCase[] = [
  {
    id: 'TC_001',
    title: 'Valid standard_user login redirects to inventory page with 6 products',
    username: 'standard_user',
    password: 'secret_sauce',
    expectedUrl: INVENTORY_URL,
    expectedHeading: 'Products',
    expectedProductCount: 6,
    expectedProductName: 'Sauce Labs Backpack',
    expectedProductPrice: '$29.99',
    verifyProductDetails: false,
  },
  {
    id: 'TC_006',
    title: 'Valid problem_user login redirects to inventory page with products',
    username: 'problem_user',
    password: 'secret_sauce',
    expectedUrl: INVENTORY_URL,
    expectedHeading: 'Products',
    expectedProductCount: 6,
    verifyProductDetails: true,
  },
];

const invalidLoginCases: InvalidLoginCase[] = [
  {
    id: 'TC_002',
    title: 'Wrong password shows mismatch error and remains on login page',
    username: 'standard_user',
    password: 'WrongPassword123',
    expectedError: MISMATCH_ERROR,
    verifyLoginButtonVisibleAndEnabled: true,
  },
  {
    id: 'TC_003',
    title: 'Wrong username shows mismatch error and remains on login page',
    username: 'invalid_user',
    password: 'secret_sauce',
    expectedError: MISMATCH_ERROR,
    verifyLoginButtonVisibleAndEnabled: true,
  },
  {
    id: 'TC_004',
    title: 'Locked out user with correct password shows locked out error',
    username: 'locked_out_user',
    password: 'secret_sauce',
    expectedError: LOCKED_OUT_ERROR,
    verifyLoginButtonVisibleAndEnabled: false,
  },
];

abstract class BasePage {
  protected readonly page: Page;
  protected readonly errorMessage: Locator;

  protected constructor(page: Page) {
    this.page = page;
    this.errorMessage = page.getByTestId('error');
  }

  async verifyUrl(expectedUrl: string): Promise<void> {
    await expect(this.page).toHaveURL(expectedUrl);
  }

  async verifyNoErrorMessage(): Promise<void> {
    await expect(this.errorMessage).toBeHidden();
  }

  async captureScreenshot(filePath: string): Promise<void> {
    await this.page.screenshot({ path: filePath, fullPage: true });
  }
}

class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByTestId('username');
    this.passwordInput = page.getByTestId('password');
    this.loginButton = page.getByTestId('login-button');
  }

  async goto(): Promise<void> {
    await this.page.goto(BASE_URL);
  }

  async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async clickLoginButton(): Promise<void> {
    await this.loginButton.click();
  }

  async login(username: string, password: string): Promise<void> {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLoginButton();
  }

  async verifyErrorMessage(expectedError: string): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toHaveText(expectedError);
  }

  async verifyLoginButtonVisibleAndEnabled(): Promise<void> {
    await expect(this.loginButton).toBeVisible();
    await expect(this.loginButton).toBeEnabled();
  }

  async verifyLoginFormVisible(): Promise<void> {
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }

  async verifyCredentialFieldsEmpty(): Promise<void> {
    await expect(this.usernameInput).toHaveValue('');
    await expect(this.passwordInput).toHaveValue('');
  }
}

class InventoryPage extends BasePage {
  readonly pageTitle: Locator;
  readonly productCards: Locator;
  readonly menuButton: Locator;
  readonly logoutLink: Locator;

  constructor(page: Page) {
    super(page);
    this.pageTitle = page.locator('.title');
    this.productCards = page.locator('.inventory_item');
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutLink = page.getByRole('link', { name: 'Logout' });
  }

  async verifyProductsHeading(expectedHeading: string): Promise<void> {
    await expect(this.pageTitle).toBeVisible();
    await expect(this.pageTitle).toHaveText(expectedHeading);
  }

  async verifyProductsHeadingNotDisplayed(): Promise<void> {
    await expect(this.pageTitle).toBeHidden();
  }

  async verifyProductCount(expectedCount: number): Promise<void> {
    await expect(this.productCards).toHaveCount(expectedCount);
  }

  async verifyProductCardsNotDisplayed(): Promise<void> {
    await expect(this.productCards).toHaveCount(0);
  }

  async verifyProductDisplayed(productName: string, expectedPrice: string): Promise<void> {
    const productCard = this.productCards.filter({ hasText: productName });
    await expect(productCard).toBeVisible();
    await expect(productCard).toHaveCount(1);
    await expect(productCard.locator('.inventory_item_price')).toHaveText(expectedPrice);
    await expect(productCard.getByRole('button', { name: 'Add to cart' })).toBeVisible();
  }

  async verifyAllProductsHaveNamePriceAndAddToCartButton(): Promise<void> {
    await expect(this.productCards).toHaveCount(6);
    const count = await this.productCards.count();

    for (let i = 0; i < count; i++) {
      const productCard = this.productCards.nth(i);
      const productName = productCard.locator('.inventory_item_name');
      const productPrice = productCard.locator('.inventory_item_price');
      const addToCartButton = productCard.getByRole('button', { name: 'Add to cart' });

      await expect(productName).toBeVisible();
      expect((await productName.innerText()).trim().length).toBeGreaterThan(0);

      await expect(productPrice).toBeVisible();
      expect((await productPrice.innerText()).trim().length).toBeGreaterThan(0);

      await expect(addToCartButton).toBeVisible();
    }
  }

  async clickMenuButton(): Promise<void> {
    await this.menuButton.click();
  }

  async clickLogoutLink(): Promise<void> {
    await expect(this.logoutLink).toBeVisible();
    await this.logoutLink.click();
  }

  async logout(): Promise<void> {
    await this.clickMenuButton();
    await this.clickLogoutLink();
  }
}

interface PageObjectFixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
}

const test = base.extend<PageObjectFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

test.describe('SauceDemo - Login and Logout', () => {
  test.afterEach(async ({ loginPage }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      const fileName = testInfo.title.replace(/[^a-z0-9]+/gi, '-');
      await loginPage.captureScreenshot(`test-results/${fileName}-failure.png`);
    }
  });

  for (const data of validLoginCases) {
    test(`${data.id}: ${data.title}`, async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();
      await loginPage.login(data.username, data.password);
      await inventoryPage.verifyUrl(data.expectedUrl);
      await inventoryPage.verifyProductsHeading(data.expectedHeading);
      await inventoryPage.verifyProductCount(data.expectedProductCount);

      if (data.expectedProductName && data.expectedProductPrice) {
        await inventoryPage.verifyProductDisplayed(data.expectedProductName, data.expectedProductPrice);
      }

      if (data.verifyProductDetails) {
        await inventoryPage.verifyAllProductsHaveNamePriceAndAddToCartButton();
      }

      await inventoryPage.verifyNoErrorMessage();
    });
  }

  for (const data of invalidLoginCases) {
    test(`${data.id}: ${data.title}`, async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();
      await loginPage.login(data.username, data.password);
      await loginPage.verifyUrl(BASE_URL);
      await loginPage.verifyErrorMessage(data.expectedError);
      await inventoryPage.verifyProductsHeadingNotDisplayed();

      if (data.verifyLoginButtonVisibleAndEnabled) {
        await loginPage.verifyLoginButtonVisibleAndEnabled();
      }
    });
  }

  test('TC_005: Logged in user logs out and returns to login page', async ({ loginPage, inventoryPage }) => {
    await loginPage.goto();
    await loginPage.login('standard_user', 'secret_sauce');
    await inventoryPage.verifyUrl(INVENTORY_URL);
    await inventoryPage.logout();
    await loginPage.verifyUrl(BASE_URL);
    await loginPage.verifyLoginFormVisible();
    await loginPage.verifyCredentialFieldsEmpty();
    await inventoryPage.verifyProductCardsNotDisplayed();
  });
});