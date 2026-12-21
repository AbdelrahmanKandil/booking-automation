import { test, expect, Page, Locator } from '@playwright/test';

// ==========================================
// BASE PAGE OBJECT
// ==========================================
class BasePage {
  protected page: Page;
  protected baseUrl: string;

  constructor(page: Page) {
    this.page = page;
    this.baseUrl = process.process?.env?.BASE_URL ?? 'https://www.saucedemo.com';
  }

  async navigate(path: string = '') {
    await this.page.goto(`${this.baseUrl}${path}`);
  }
}

// ==========================================
// LOGIN PAGE OBJECT
// ==========================================
class LoginPage extends BasePage {
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;

  constructor(page: Page) {
    super(page);
    // LOCATOR: verify against the real page
    this.usernameInput = this.page.getByRole('textbox', { name: 'Username' });
    this.passwordInput = this.page.getByRole('textbox', { name: 'Password' });
    this.loginButton = this.page.getByRole('button', { name: 'Login' });
  }

  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}

// ==========================================
// INVENTORY PAGE OBJECT
// ==========================================
class InventoryPage extends BasePage {
  private readonly productsHeader: Locator;
  private readonly shoppingCartIcon: Locator;
  private readonly productsContainer: Locator;

  constructor(page: Page) {
    super(page);
    // LOCATOR: verify against the real page
    this.productsHeader = this.page.getByText('Products', { exact: true });
    this.shoppingCartIcon = this.page.locator('[data-test="shopping-cart-link"]'); // LOCATOR: verify against the real page
    this.productsContainer = this.page.locator('[data-test="inventory-container"]'); // LOCATOR: verify against the real page
  }

  async verifyInventoryPageLoaded() {
    await expect(this.page).toHaveURL(`${this.baseUrl}/inventory.html`);
    await expect(this.productsContainer).toBeVisible();
    await expect(this.shoppingCartIcon).toBeVisible();
    await expect(this.productsHeader).toBeVisible();
  }
}

// ==========================================
// TEST DATA
// ==========================================
interface LoginTestData {
  id: string;
  title: string;
  username: string;
  password: string;
}

const testData: LoginTestData[] = [
  {
    id: 'TC_001',
    title: 'Standard user successfully logs in and views inventory page',
    username: 'standard_user',
    password: 'secret_sauce',
  },
];

// ==========================================
// TEST SUITE
// ==========================================
test.describe('SauceDemo E-Commerce Tests', () => {
  
  for (const data of testData) {
    test(`${data.id} - ${data.title}`, async ({ page }) => {
      // Initialize Page Objects via composition/instantiation
      const loginPage = new LoginPage(page);
      const inventoryPage = new InventoryPage(page);

      // Precondition: Browser is open to the base URL (handled by navigate)
      await loginPage.navigate();

      // Steps: Enter username, password, and click login
      await loginPage.login(data.username, data.password);

      // Expected Results: Verify URL and dashboard components
      await inventoryPage.verifyInventoryPageLoaded();
    });
  }

  // Failure handling and screenshot hook
  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach('failure-screenshot', {
        body: screenshot,
        contentType: 'image/png',
      });
    }
  });
});