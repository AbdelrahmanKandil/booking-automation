import { test, expect, type Page, type Locator } from '@playwright/test';

const BASE_URL = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/$/, '');

class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  protected async expectCurrentUrl(expectedUrl: string): Promise<void> {
    await expect(this.page).toHaveURL(expectedUrl);
  }
}

class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorContainer: Locator;
  readonly swagLabsLogo: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorContainer = page.locator('[data-test="error"]'); // LOCATOR: verify against the real page
    this.swagLabsLogo = page.getByText('Swag Labs', { exact: true });
  }

  async goto(): Promise<void> {
    await this.page.goto(`${BASE_URL}/`);
    await expect(this.usernameInput).toBeVisible();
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

  async expectErrorMessage(expectedMessage: string): Promise<void> {
    await expect(this.errorContainer).toBeVisible();
    await expect(this.errorContainer).toContainText(expectedMessage);
  }

  async expectOnLoginPage(): Promise<void> {
    await this.expectCurrentUrl(`${BASE_URL}/`);
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
  }

  async expectSwagLabsLogoVisible(): Promise<void> {
    await expect(this.swagLabsLogo).toBeVisible();
  }
}

class InventoryPage extends BasePage {
  readonly swagLabsHeader: Locator;
  readonly productItems: Locator;
  readonly shoppingCartLink: Locator;
  readonly burgerMenuButton: Locator;
  readonly logoutLink: Locator;

  constructor(page: Page) {
    super(page);
    this.swagLabsHeader = page.getByText('Swag Labs', { exact: true });
    this.productItems = page.locator('.inventory_item'); // LOCATOR: verify against the real page
    this.shoppingCartLink = page.locator('[data-test="shopping-cart-link"]'); // LOCATOR: verify against the real page
    this.burgerMenuButton = page.locator('#react-burger-menu-btn'); // LOCATOR: verify against the real page
    this.logoutLink = page.getByRole('link', { name: 'Logout' });
  }

  async expectOnInventoryPage(): Promise<void> {
    await this.expectCurrentUrl(`${BASE_URL}/inventory.html`);
    await expect(this.swagLabsHeader).toBeVisible();
    await expect(this.productItems.first()).toBeVisible();
  }

  async expectSwagLabsHeaderVisible(): Promise<void> {
    await expect(this.swagLabsHeader).toBeVisible();
  }

  async expectAtLeastSixProducts(): Promise<void> {
    await expect.poll(async () => this.productItems.count()).toBeGreaterThanOrEqual(6);
  }

  async expectProductWithPrice(productName: string, price: string): Promise<void> {
    const product = this.productItems.filter({ hasText: productName }).first();
    await expect(product).toBeVisible();
    await expect(product).toContainText(productName);
    await expect(product).toContainText(price);
  }

  async expectShoppingCartIconVisible(): Promise<void> {
    await expect(this.shoppingCartLink).toBeVisible();
  }

  async expectProductGridNotDisplayed(): Promise<void> {
    await expect(this.productItems.first()).toBeHidden();
  }

  async openBurgerMenu(): Promise<void> {
    await this.burgerMenuButton.click();
    await expect(this.logoutLink).toBeVisible();
  }

  async clickLogout(): Promise<void> {
    await this.logoutLink.click();
  }
}

interface PageObjects {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
}

const testWithFixtures = test.extend<PageObjects>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
});

testWithFixtures.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    const sanitizedTitle = testInfo.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    await page
      .screenshot({ path: `test-results/${sanitizedTitle}.png`, fullPage: true })
      .catch(() => undefined);
  }
});

interface LogoutLoginData {
  username: string;
  password: string;
}

const logoutLoginData: LogoutLoginData[] = [
  { username: 'standard_user', password: 'secret_sauce' },
];

for (const data of logoutLoginData) {
  testWithFixtures(
    'TC_006: Logout from inventory page returns user to login page',
    async ({ loginPage, inventoryPage }) => {
      // Arrange: log in as standard_user so the inventory page is displayed.
      await loginPage.goto();
      await loginPage.login(data.username, data.password);
      await inventoryPage.expectOnInventoryPage();

      // Act: open the burger menu and log out.
      await inventoryPage.openBurgerMenu();
      await inventoryPage.clickLogout();

      // Assert: back on the login page with no inventory grid.
      await loginPage.expectOnLoginPage();
      await loginPage.expectSwagLabsLogoVisible();
      await inventoryPage.expectProductGridNotDisplayed();
    },
  );
}