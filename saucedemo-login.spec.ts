import { test as baseTest, expect, type Locator, type Page } from '@playwright/test';

const BASE_URL: string = process.env.BASE_URL ?? 'https://www.saucedemo.com';

abstract class BasePage {
  protected readonly page: Page;

  protected constructor(page: Page) {
    this.page = page;
  }
}

class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('[data-test="login-button"]');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async open(): Promise<void> {
    await this.page.goto(BASE_URL);
  }

  async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  async login(username: string, password: string): Promise<void> {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLogin();
  }

  async expectErrorMessage(expectedMessage: string): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toContainText(expectedMessage);
  }
}

class InventoryPage extends BasePage {
  readonly inventoryList: Locator;
  readonly inventoryItems: Locator;
  readonly title: Locator;

  constructor(page: Page) {
    super(page);
    // LOCATOR: verify against the real page
    this.inventoryItems = page.locator('.inventory_item, [data-test="inventory-item"]');
    this.inventoryList = page.locator('.inventory_list, [data-test="inventory-list"]');
    this.title = page.getByText('Products', { exact: true });
  }

  async expectInventoryPageIsVisible(): Promise<void> {
    await expect(this.title).toBeVisible();
    await expect(this.inventoryList).toBeVisible();
  }

  async expectProductCount(expectedCount: number): Promise<void> {
    await expect(this.inventoryItems).toHaveCount(expectedCount);
  }

  async expectNoInventoryIsShown(): Promise<void> {
    await expect(this.inventoryItems).toHaveCount(0);
  }

  async expectAllProductsHaveNamePriceAndAddToCart(): Promise<void> {
    await expect(this.inventoryItems).not.toHaveCount(0);
    const productCount: number = await this.inventoryItems.count();

    for (let index = 0; index < productCount; index++) {
      const item: Locator = this.inventoryItems.nth(index);
      // LOCATOR: verify against the real page
      const nameLocator: Locator = item.locator('[data-test="inventory-item-name"], .inventory_item_name');
      const priceLocator: Locator = item.locator('[data-test="inventory-item-price"], .inventory_item_price');
      const addToCartButton: Locator = item.getByRole('button', { name: 'Add to cart' });

      await expect(nameLocator).toBeVisible();
      const nameText: string | null = await nameLocator.textContent();
      expect(nameText).not.toBeNull();
      expect(nameText?.trim().length).toBeGreaterThan(0);

      await expect(priceLocator).toBeVisible();
      await expect(priceLocator).toContainText('$');

      await expect(addToCartButton).toBeVisible();
      await expect(addToCartButton).toHaveText('Add to cart');
    }
  }
}

interface PageFixtures {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
}

const test = baseTest.extend<PageFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

interface LoginTestCase {
  id: string;
  title: string;
  username: string;
  password: string;
  shouldLoginSuccessfully: boolean;
  expectedProductCount?: number;
  expectedErrorMessage?: string;
}

const loginTestCases: LoginTestCase[] = [
  {
    id: 'TC_001',
    title: 'Valid user logs in and reaches the inventory',
    username: 'standard_user',
    password: 'secret_sauce',
    shouldLoginSuccessfully: true,
    expectedProductCount: 6,
  },
  {
    id: 'TC_002',
    title: 'Wrong password shows mismatch error and keeps user on login',
    username: 'standard_user',
    password: 'wrong_pass_123',
    shouldLoginSuccessfully: false,
    expectedErrorMessage: 'Username and password do not match any user in this service',
  },
];

test.describe('SauceDemo login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach('screenshot-on-failure', {
        body: await page.screenshot({ fullPage: true }),
        contentType: 'image/png',
      });
    }
  });

  for (const row of loginTestCases) {
    test(`${row.id}: ${row.title}`, async ({ page, loginPage, inventoryPage }) => {
      await loginPage.login(row.username, row.password);

      if (row.shouldLoginSuccessfully) {
        await expect(page).toHaveURL(/\/inventory\.html$/);
        await inventoryPage.expectInventoryPageIsVisible();
        await inventoryPage.expectProductCount(row.expectedProductCount ?? 6);
        await inventoryPage.expectAllProductsHaveNamePriceAndAddToCart();
      } else {
        if (row.expectedErrorMessage) {
          await loginPage.expectErrorMessage(row.expectedErrorMessage);
        }

        if (BASE_URL.includes('saucedemo.com')) {
          await expect(page).toHaveURL(/saucedemo\.com\/?$/);
        } else {
          await expect(page).toHaveURL(/\/$/);
        }

        await expect(page).not.toHaveURL(/\/inventory\.html$/);
        await inventoryPage.expectNoInventoryIsShown();
      }
    });
  }
});