import { test as base, expect, type Page, type Locator } from '@playwright/test';

/**
 * TC_001: Valid standard_user login redirects to inventory page with 6 products
 *
 * Self-contained spec: BasePage/LoginPage/InventoryPage, fixtures, data and
 * the test are colocated so this single file is executable standalone:
 *   npx playwright test TC_001-ValidStandardUserLogin.spec.ts
 * In a multi-file framework the page-object classes would live under pages/.
 */

// ---------------------------------------------------------------------------
// Constants & externalized test data (data-driven execution)
// ---------------------------------------------------------------------------

const BASE_URL = 'https://www.saucedemo.com/';
const INVENTORY_URL = 'https://www.saucedemo.com/inventory.html';

interface ValidLoginCredentials {
  username: string;
  password: string;
  expectedUrl: string;
  expectedPageTitle: string;
  expectedProductCount: number;
  expectedProductName: string;
  expectedProductPrice: string;
}

const VALID_LOGIN_DATA: readonly ValidLoginCredentials[] = [
  {
    username: 'standard_user',
    password: 'secret_sauce',
    expectedUrl: INVENTORY_URL,
    expectedPageTitle: 'Products',
    expectedProductCount: 6,
    expectedProductName: 'Sauce Labs Backpack',
    expectedProductPrice: '$29.99',
  },
];

// ---------------------------------------------------------------------------
// Page Objects (strict POM separation: no locators/actions in test bodies)
// ---------------------------------------------------------------------------

abstract class BasePage {
  protected readonly page: Page;

  protected constructor(page: Page) {
    this.page = page;
  }

  protected async navigateTo(url: string): Promise<void> {
    await this.page.goto(url);
  }

  public async takeScreenshot(path: string): Promise<void> {
    await this.page.screenshot({ path, fullPage: true });
  }
}

class LoginPage extends BasePage {
  public readonly usernameInput: Locator;
  public readonly passwordInput: Locator;
  public readonly loginButton: Locator;
  public readonly errorMessage: Locator;

  public constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    // SauceDemo renders the login error banner with data-test="error";
    // it has no ARIA role/label, so a CSS attribute locator is used here.
    this.errorMessage = page.locator('[data-test="error"]');
  }

  public async open(): Promise<void> {
    await this.navigateTo(BASE_URL);
  }

  public async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  public async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  public async clickLoginButton(): Promise<void> {
    await this.loginButton.click();
  }

  public async login(username: string, password: string): Promise<void> {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLoginButton();
  }
}

class InventoryPage extends BasePage {
  public readonly pageTitle: Locator;
  public readonly productCards: Locator;

  public constructor(page: Page) {
    super(page);
    // SauceDemo renders the "Products" title as a <span data-test="title">,
    // not a heading element, and product items use data-test attributes.
    // These locators are therefore more reliable than role/text-only ones here,
    // while text assertions in the test still verify the exact content.
    this.pageTitle = page.locator('[data-test="title"]');
    this.productCards = page.locator('[data-test="inventory-item"]');
  }

  public getProductCardLocator(productName: string): Locator {
    return this.productCards.filter({ hasText: productName });
  }

  public getProductNameLocator(productName: string): Locator {
    return this.getProductCardLocator(productName).locator(
      '[data-test="inventory-item-name"]',
    );
  }

  public getProductPriceLocator(productName: string): Locator {
    return this.getProductCardLocator(productName).locator(
      '[data-test="inventory-item-price"]',
    );
  }
}

// ---------------------------------------------------------------------------
// Fixtures: page-object initialization for every test
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Tests: data-driven, one independent test per externalized data row.
// Playwright creates a fresh isolated browser context per test, which
// satisfies the "browser session is logged out" precondition.
// ---------------------------------------------------------------------------

test.describe('TC_001: Valid standard_user login to inventory page', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test.afterEach(async ({ loginPage }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      const screenshotPath = testInfo.outputPath(
        `TC_001-failure-${Date.now()}.png`,
      );
      await loginPage.takeScreenshot(screenshotPath);
      await testInfo.attach('TC_001 failure screenshot', {
        path: screenshotPath,
        contentType: 'image/png',
      });
    }
  });

  for (const credentials of VALID_LOGIN_DATA) {
    test(
      `TC_001: Valid ${credentials.username} login redirects to inventory page with ${credentials.expectedProductCount} products`,
      async ({ page, loginPage, inventoryPage }) => {
        // Act: login with the data-driven valid credentials
        await loginPage.login(credentials.username, credentials.password);

        const productCard = inventoryPage.getProductCardLocator(
          credentials.expectedProductName,
        );
        const productName = inventoryPage.getProductNameLocator(
          credentials.expectedProductName,
        );
        const productPrice = inventoryPage.getProductPriceLocator(
          credentials.expectedProductName,
        );

        // Assert: redirect, heading, product count/content, and no error.
        // All assertions auto-wait via Playwright; no explicit waits needed.
        await expect(page).toHaveURL(credentials.expectedUrl);

        await expect(inventoryPage.pageTitle).toBeVisible();
        await expect(inventoryPage.pageTitle).toHaveText(
          credentials.expectedPageTitle,
        );

        await expect(inventoryPage.productCards).toHaveCount(
          credentials.expectedProductCount,
        );
        await expect(productCard).toBeVisible();
        await expect(productCard).toHaveCount(1);
        await expect(productName).toBeVisible();
        await expect(productName).toHaveText(credentials.expectedProductName);
        await expect(productPrice).toBeVisible();
        await expect(productPrice).toHaveText(
          credentials.expectedProductPrice,
        );

        await expect(loginPage.errorMessage).toBeHidden();
      },
    );
  }
});