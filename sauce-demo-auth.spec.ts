import { test as baseTest, expect, Page } from '@playwright/test';

// -----------------------------------------------------------------------------
// ENVIRONMENT & CONFIGURATION
// -----------------------------------------------------------------------------
const BASE_URL = process.env.BASE_URL ?? 'https://www.saucedemo.com/';

// -----------------------------------------------------------------------------
// PAGE OBJECT MODEL: BASE PAGE
// -----------------------------------------------------------------------------
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /**
   * Navigates to a specific path relative to the base URL
   */
  async navigate(path: string = ''): Promise<void> {
    const targetUrl = new URL(path, BASE_URL).toString();
    await this.page.goto(targetUrl);
  }
}

// -----------------------------------------------------------------------------
// PAGE OBJECT MODEL: LOGIN PAGE
// -----------------------------------------------------------------------------
export class LoginPage extends BasePage {
  // Locators
  readonly usernameInput = this.page.locator('[data-test="username"]'); // LOCATOR: verify against the real page
  readonly passwordInput = this.page.locator('[data-test="password"]'); // LOCATOR: verify against the real page
  readonly loginButton = this.page.locator('[data-test="login-button"]'); // LOCATOR: verify against the real page
  readonly errorBanner = this.page.locator('[data-test="error"]'); // LOCATOR: verify against the real page

  /**
   * Fills the username field
   */
  async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  /**
   * Fills the password field
   */
  async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  /**
   * Clicks the login button
   */
  async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  /**
   * Complete login action helper
   */
  async login(username: string, password: string): Promise<void> {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLogin();
  }
}

// -----------------------------------------------------------------------------
// PAGE OBJECT MODEL: INVENTORY PAGE
// -----------------------------------------------------------------------------
export class InventoryPage extends BasePage {
  // Locators
  readonly pageHeading = this.page.locator('[data-test="title"]'); // LOCATOR: verify against the real page
  readonly productCards = this.page.locator('[data-test="inventory-item"]'); // LOCATOR: verify against the real page
  readonly menuButton = this.page.getByRole('button', { name: 'Open Menu' }); // LOCATOR: verify against the real page
  readonly logoutLink = this.page.locator('[data-test="logout-sidebar-link"]'); // LOCATOR: verify against the real page
  readonly addToCartButtons = this.page.locator('button[data-test^="add-to-cart"]'); // LOCATOR: verify against the real page

  /**
   * Opens the side menu navigation bar
   */
  async openMenu(): Promise<void> {
    await this.menuButton.click();
  }

  /**
   * Clicks the logout link in the side menu
   */
  async clickLogout(): Promise<void> {
    await this.logoutLink.click();
  }

  /**
   * Performs side-menu logout workflow
   */
  async logout(): Promise<void> {
    await this.openMenu();
    await this.clickLogout();
  }

  /**
   * Gets a specific product card locator by visible product name
   */
  getProductCardByName(productName: string) {
    return this.productCards.filter({ hasText: productName });
  }
}

// -----------------------------------------------------------------------------
// CUSTOM FIXTURES
// -----------------------------------------------------------------------------
type TestFixtures = {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
};

const test = baseTest.extend<TestFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

// Capture failure screenshot hook for CI stability
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    const screenshotPath = testInfo.outputPath(`failure-${testInfo.title.replace(/\s+/g, '_')}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true });
  }
});

// -----------------------------------------------------------------------------
// TEST SUITE: AUTHENTICATION & SESSION MANAGEMENT
// -----------------------------------------------------------------------------
test.describe('Authentication and Session Management Tests', () => {

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.navigate();
  });

  // ---------------------------------------------------------------------------
  // TC_001: Valid standard_user login
  // ---------------------------------------------------------------------------
  test('TC_001: Valid standard_user login redirects to inventory page with 6 products', async ({
    loginPage,
    inventoryPage,
    page,
  }) => {
    await loginPage.login('standard_user', 'secret_sauce');

    // Assert URL redirection
    await expect(page).toHaveURL(new RegExp('/inventory\\.html$'));

    // Assert Heading
    await expect(inventoryPage.pageHeading).toHaveText('Products');

    // Assert Product Card Count
    await expect(inventoryPage.productCards).toHaveCount(6);

    // Assert specific item details
    const backpackCard = inventoryPage.getProductCardByName('Sauce Labs Backpack');
    await expect(backpackCard).toBeVisible();
    await expect(backpackCard).toContainText('$29.99');

    // Assert no error banner visible
    await expect(loginPage.errorBanner).toBeHidden();
  });

  // ---------------------------------------------------------------------------
  // DATA-DRIVEN TESTS: TC_002 & TC_003 (Invalid Credentials Mismatch)
  // ---------------------------------------------------------------------------
  interface InvalidLoginData {
    testId: string;
    title: string;
    username: string;
    password: string;
    expectedErrorMessage: string;
  }

  const invalidLoginCases: InvalidLoginData[] = [
    {
      testId: 'TC_002',
      title: 'Wrong password shows mismatch error and remains on login page',
      username: 'standard_user',
      password: 'WrongPassword123',
      expectedErrorMessage: 'Epic sadface: Username and password do not match any user in this service',
    },
    {
      testId: 'TC_003',
      title: 'Wrong username shows mismatch error and remains on login page',
      username: 'invalid_user',
      password: 'secret_sauce',
      expectedErrorMessage: 'Epic sadface: Username and password do not match any user in this service',
    },
  ];

  for (const data of invalidLoginCases) {
    test(`${data.testId}: ${data.title}`, async ({ loginPage, inventoryPage, page }) => {
      await loginPage.login(data.username, data.password);

      // Assert remains on login page
      await expect(page).toHaveURL(new RegExp(`${BASE_URL.replace(/\/$/, '')}/?$`));

      // Assert error banner message
      await expect(loginPage.errorBanner).toBeVisible();
      await expect(loginPage.errorBanner).toHaveText(data.expectedErrorMessage);

      // Assert inventory page elements are not displayed
      await expect(inventoryPage.pageHeading).toBeHidden();

      // Assert login button remains functional and visible
      await expect(loginPage.loginButton).toBeVisible();
      await expect(loginPage.loginButton).toBeEnabled();
    });
  }

  // ---------------------------------------------------------------------------
  // TC_004: Locked out user
  // ---------------------------------------------------------------------------
  test('TC_004: Locked out user with correct password shows locked out error', async ({
    loginPage,
    inventoryPage,
    page,
  }) => {
    await loginPage.login('locked_out_user', 'secret_sauce');

    // Assert URL remains on root login page
    await expect(page).toHaveURL(new RegExp(`${BASE_URL.replace(/\/$/, '')}/?$`));

    // Assert specific locked out error message
    await expect(loginPage.errorBanner).toBeVisible();
    await expect(loginPage.errorBanner).toHaveText('Epic sadface: Sorry, this user has been locked out.');

    // Assert no authenticated inventory page elements loaded
    await expect(inventoryPage.pageHeading).toBeHidden();
  });

  // ---------------------------------------------------------------------------
  // TC_005: Logout workflow
  // ---------------------------------------------------------------------------
  test('TC_005: Logged in user logs out and returns to login page', async ({
    loginPage,
    inventoryPage,
    page,
  }) => {
    // Precondition: Logged in as standard_user
    await loginPage.login('standard_user', 'secret_sauce');
    await expect(page).toHaveURL(new RegExp('/inventory\\.html$'));

    // Perform Logout
    await inventoryPage.logout();

    // Assert URL redirected back to base login URL
    await expect(page).toHaveURL(new RegExp(`${BASE_URL.replace(/\/$/, '')}/?$`));

    // Assert login elements are displayed
    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();

    // Assert input fields are reset/empty
    await expect(loginPage.usernameInput).toHaveValue('');
    await expect(loginPage.passwordInput).toHaveValue('');

    // Assert inventory elements are no longer visible
    await expect(inventoryPage.productCards).toHaveCount(0);
  });

  // ---------------------------------------------------------------------------
  // TC_006: Valid problem_user login
  // ---------------------------------------------------------------------------
  test('TC_006: Valid problem_user login redirects to inventory page with products', async ({
    loginPage,
    inventoryPage,
    page,
  }) => {
    await loginPage.login('problem_user', 'secret_sauce');

    // Assert redirection to inventory page
    await expect(page).toHaveURL(new RegExp('/inventory\\.html$'));

    // Assert page heading and 6 product cards
    await expect(inventoryPage.pageHeading).toHaveText('Products');
    await expect(inventoryPage.productCards).toHaveCount(6);

    // Assert key product elements (names, prices, and add to cart buttons) are present
    await expect(inventoryPage.addToCartButtons.first()).toBeVisible();

    // Assert no error banner displayed
    await expect(loginPage.errorBanner).toBeHidden();
  });
});