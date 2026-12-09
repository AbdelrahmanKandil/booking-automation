import { test as base, expect, type Locator, type Page } from '@playwright/test';

/* ------------------------------------------------------------------ */
/* Constants & Types                                                   */
/* ------------------------------------------------------------------ */

const BASE_URL = 'https://www.saucedemo.com/';
const INVENTORY_URL = 'https://www.saucedemo.com/inventory.html';
const VALID_PASSWORD = 'secret_sauce';

const MISMATCH_ERROR =
  'Epic sadface: Username and password do not match any user in this service';
const LOCKED_OUT_ERROR =
  'Epic sadface: Sorry, this user has been locked out.';

interface LoginCredentials {
  readonly username: string;
  readonly password: string;
}

interface ExpectedProduct {
  readonly name: string;
  readonly price: string;
}

interface ValidLoginCase {
  readonly testId: string;
  readonly title: string;
  readonly credentials: LoginCredentials;
  readonly expectedProduct?: ExpectedProduct;
}

interface InvalidLoginCase {
  readonly testId: string;
  readonly title: string;
  readonly credentials: LoginCredentials;
  readonly expectedError: string;
}

/* ------------------------------------------------------------------ */
/* Base Page Object                                                    */
/* ------------------------------------------------------------------ */

class BasePage {
  protected readonly page: Page;
  protected readonly errorBanner: Locator;

  constructor(page: Page) {
    this.page = page;
    this.errorBanner = page.locator('[data-test="error"]');
  }

  protected async navigateTo(url: string): Promise<void> {
    await this.page.goto(url);
  }

  public getCurrentUrl(): string {
    return this.page.url();
  }

  public async expectCurrentUrl(expectedUrl: string): Promise<void> {
    await expect(this.page).toHaveURL(expectedUrl);
  }

  public async expectNoErrorMessage(): Promise<void> {
    await expect(this.errorBanner).toHaveCount(0);
  }

  public async expectNoAuthenticatedSession(): Promise<void> {
    const cookies = await this.page.context().cookies();
    const sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session-username',
    );
    expect(sessionCookie?.value).toBeUndefined();
  }
}

/* ------------------------------------------------------------------ */
/* Reusable Components                                                 */
/* ------------------------------------------------------------------ */

class SidebarMenuComponent extends BasePage {
  public readonly menuButton: Locator;
  public readonly logoutLink: Locator;

  constructor(page: Page) {
    super(page);
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutLink = page.getByRole('link', { name: 'Logout' });
  }

  public async openMenu(): Promise<void> {
    await expect(this.menuButton).toBeVisible();
    await this.menuButton.click();
    await expect(this.logoutLink).toBeVisible();
  }

  public async clickLogout(): Promise<void> {
    await expect(this.logoutLink).toBeVisible();
    await this.logoutLink.click();
  }

  public async logout(): Promise<void> {
    await this.openMenu();
    await this.clickLogout();
  }
}

/* ------------------------------------------------------------------ */
/* Page Objects                                                        */
/* ------------------------------------------------------------------ */

class LoginPage extends BasePage {
  public readonly usernameInput: Locator;
  public readonly passwordInput: Locator;
  public readonly loginButton: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
  }

  public async goto(): Promise<void> {
    await this.navigateTo(BASE_URL);
    await expect(this.usernameInput).toBeVisible();
  }

  public async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  public async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  public async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  public async login(credentials: LoginCredentials): Promise<void> {
    await this.enterUsername(credentials.username);
    await this.enterPassword(credentials.password);
    await this.clickLogin();
  }

  public async expectErrorMessage(expectedError: string): Promise<void> {
    await expect(this.errorBanner).toBeVisible();
    await expect(this.errorBanner).toHaveText(expectedError);
  }

  public async expectLoginButtonVisibleAndEnabled(): Promise<void> {
    await expect(this.loginButton).toBeVisible();
    await expect(this.loginButton).toBeEnabled();
  }

  public async expectLoginFormVisible(): Promise<void> {
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
    await expect(this.loginButton).toBeEnabled();
  }

  public async expectCredentialsEmpty(): Promise<void> {
    await expect(this.usernameInput).toHaveValue('');
    await expect(this.passwordInput).toHaveValue('');
  }
}

class InventoryPage extends BasePage {
  public readonly sidebarMenu: SidebarMenuComponent;
  public readonly pageTitle: Locator;
  public readonly productCards: Locator;
  public readonly productNames: Locator;
  public readonly productPrices: Locator;
  public readonly addToCartButtons: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebarMenu = new SidebarMenuComponent(page);
    this.pageTitle = page.getByText('Products', { exact: true });
    this.productCards = page.locator('.inventory_item');
    this.productNames = page.locator('.inventory_item_name');
    this.productPrices = page.locator('.inventory_item_price');
    this.addToCartButtons = page.getByRole('button', { name: 'Add to cart' });
  }

  public async expectInventoryPageLoaded(): Promise<void> {
    await this.expectCurrentUrl(INVENTORY_URL);
    await expect(this.pageTitle).toBeVisible();
    await expect(this.pageTitle).toHaveText('Products');
  }

  public async expectProductsHeadingNotVisible(): Promise<void> {
    await expect(this.pageTitle).toBeHidden();
  }

  public async expectProductCount(expectedCount: number): Promise<void> {
    await expect(this.productCards).toHaveCount(expectedCount);
  }

  public async expectProductDisplayed(
    productName: string,
    expectedPrice: string,
  ): Promise<void> {
    const productCard = this.productCards.filter({ hasText: productName });

    await expect(productCard).toBeVisible();
    await expect(productCard.locator('.inventory_item_name')).toHaveText(
      productName,
    );
    await expect(productCard.locator('.inventory_item_price')).toHaveText(
      expectedPrice,
    );
    await expect(
      productCard.getByRole('button', { name: 'Add to cart' }),
    ).toBeVisible();
    await expect(
      productCard.getByRole('button', { name: 'Add to cart' }),
    ).toBeEnabled();
  }

  public async expectAllProductsHaveNamePriceAndAddToCartButton(
    expectedCount = 6,
  ): Promise<void> {
    await this.expectProductCount(expectedCount);
    await expect(this.productNames).toHaveCount(expectedCount);
    await expect(this.productPrices).toHaveCount(expectedCount);
    await expect(this.addToCartButtons).toHaveCount(expectedCount);

    for (let index = 0; index < expectedCount; index++) {
      await expect(this.productNames.nth(index)).toBeVisible();
      await expect(this.productNames.nth(index)).toHaveText(/\S+/);
      await expect(this.productPrices.nth(index)).toBeVisible();
      await expect(this.productPrices.nth(index)).toHaveText(
        /^\$\d+\.\d{2}$/,
      );
      await expect(this.addToCartButtons.nth(index)).toBeVisible();
      await expect(this.addToCartButtons.nth(index)).toBeEnabled();
    }
  }

  public async expectNoProductsDisplayed(): Promise<void> {
    await expect(this.productCards).toHaveCount(0);
  }

  public async openMenu(): Promise<void> {
    await this.sidebarMenu.openMenu();
  }

  public async clickLogout(): Promise<void> {
    await this.sidebarMenu.clickLogout();
  }

  public async logout(): Promise<void> {
    await this.sidebarMenu.logout();
  }
}

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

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

test.use({
  baseURL: BASE_URL,
  screenshot: 'only-on-failure',
  trace: 'retain-on-failure',
});

test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === testInfo.expectedStatus) {
    return;
  }

  try {
    const screenshot = await page.screenshot({ fullPage: true });
    await testInfo.attach('screenshot-on-failure', {
      body: screenshot,
      contentType: 'image/png',
    });
  } catch {
    // Screenshot is best-effort only and must not mask the original failure.
  }
});

/* ------------------------------------------------------------------ */
/* Test Data                                                           */
/* ------------------------------------------------------------------ */

const validLoginCases: ValidLoginCase[] = [
  {
    testId: 'TC_001',
    title: 'Valid standard_user login redirects to inventory page with 6 products',
    credentials: {
      username: 'standard_user',
      password: VALID_PASSWORD,
    },
    expectedProduct: {
      name: 'Sauce Labs Backpack',
      price: '$29.99',
    },
  },
  {
    testId: 'TC_006',
    title: 'Valid problem_user login redirects to inventory page with products',
    credentials: {
      username: 'problem_user',
      password: VALID_PASSWORD,
    },
  },
];

const invalidLoginCases: InvalidLoginCase[] = [
  {
    testId: 'TC_002',
    title: 'Wrong password shows mismatch error and remains on login page',
    credentials: {
      username: 'standard_user',
      password: 'WrongPassword123',
    },
    expectedError: MISMATCH_ERROR,
  },
  {
    testId: 'TC_003',
    title: 'Wrong username shows mismatch error and remains on login page',
    credentials: {
      username: 'invalid_user',
      password: VALID_PASSWORD,
    },
    expectedError: MISMATCH_ERROR,
  },
  {
    testId: 'TC_004',
    title: 'Locked out user with correct password shows locked out error',
    credentials: {
      username: 'locked_out_user',
      password: VALID_PASSWORD,
    },
    expectedError: LOCKED_OUT_ERROR,
  },
];

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */

test.describe('SauceDemo - Login and Logout', () => {
  test.describe('Valid login - TC_001 & TC_006', () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test.each(validLoginCases)(
      '$testId: $title',
      async (testCase, { loginPage, inventoryPage }) => {
        await loginPage.login(testCase.credentials);

        await inventoryPage.expectInventoryPageLoaded();
        await inventoryPage.expectProductCount(6);
        await inventoryPage.expectAllProductsHaveNamePriceAndAddToCartButton(6);
        await inventoryPage.expectNoErrorMessage();

        if (testCase.expectedProduct) {
          await inventoryPage.expectProductDisplayed(
            testCase.expectedProduct.name,
            testCase.expectedProduct.price,
          );
        }
      },
    );
  });

  test.describe('Invalid login - TC_002, TC_003 & TC_004', () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test.each(invalidLoginCases)(
      '$testId: $title',
      async (testCase, { loginPage, inventoryPage }) => {
        await loginPage.login(testCase.credentials);

        await loginPage.expectCurrentUrl(BASE_URL);
        await loginPage.expectErrorMessage(testCase.expectedError);
        await inventoryPage.expectProductsHeadingNotVisible();
        await loginPage.expectLoginButtonVisibleAndEnabled();
        await loginPage.expectNoAuthenticatedSession();
      },
    );
  });

  test.describe('Logout - TC_005', () => {
    test('TC_005: Logged in user logs out and returns to login page', async ({
      loginPage,
      inventoryPage,
    }) => {
      await loginPage.goto();
      await loginPage.login({
        username: 'standard_user',
        password: VALID_PASSWORD,
      });
      await inventoryPage.expectInventoryPageLoaded();

      await inventoryPage.openMenu();
      await inventoryPage.clickLogout();

      await loginPage.expectCurrentUrl(BASE_URL);
      await loginPage.expectLoginFormVisible();
      await loginPage.expectCredentialsEmpty();
      await inventoryPage.expectNoProductsDisplayed();
      await inventoryPage.expectProductsHeadingNotVisible();
    });
  });
});