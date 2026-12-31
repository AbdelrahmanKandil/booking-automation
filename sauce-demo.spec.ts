import { test, expect, Page } from '@playwright/test';

// ==========================================
// BASE PAGE CLASS
// ==========================================
class BasePage {
  protected page: Page;
  protected baseUrl: string;

  constructor(page: Page) {
    this.page = page;
    this.baseUrl = process.env.BASE_URL ?? 'https://www.saucedemo.com';
  }

  async navigate(path: string = '') {
    await this.page.goto(`${this.baseUrl}/${path}`);
  }
}

// ==========================================
// LOGIN PAGE OBJECT
// ==========================================
class LoginPage extends BasePage {
  // Locators using robust strategies (getByRole, getByLabel, or specific attributes)
  private readonly usernameInput = this.page.locator('[data-test="username"]'); // LOCATOR: verify against the real page
  private readonly passwordInput = this.page.locator('[data-test="password"]'); // LOCATOR: verify against the real page
  private readonly loginButton = this.page.getByRole('button', { name: 'Login' });

  constructor(page: Page) {
    super(page);
  }

  async open() {
    await this.navigate('');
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
  // Locators for the inventory/products page
  private readonly productsHeader = this.page.getByText('Products'); // LOCATOR: verify against the real page
  private readonly inventoryContainer = this.page.locator('[data-test="inventory-container"]'); // LOCATOR: verify against the real page

  constructor(page: Page) {
    super(page);
  }

  async assertOnInventoryPage() {
    await expect(this.page).toHaveURL(`${this.baseUrl}/inventory.html`);
    await expect(this.productsHeader).toBeVisible();
    await expect(this.inventoryContainer).toBeVisible();
  }
}

// ==========================================
// TEST DATA DEFINITION
// ==========================================
const loginTestData = [
  {
    testName: 'Successful login with standard user credentials lands on inventory page',
    username: 'standard_user',
    password: 'secret_sauce',
  },
];

// ==========================================
// TEST SUITE (Data-driven using for...of)
// ==========================================
for (const data of loginTestData) {
  test(data.testName, async ({ page }) => {
    // Clear cookies and cache if needed
    await page.context().clearCookies();

    const loginPage = new LoginPage(page);
    const inventoryPage = new InventoryPage(page);

    // Steps
    await loginPage.open();
    await loginPage.login(data.username, data.password);

    // Expected Results
    await inventoryPage.assertOnInventoryPage();
  });
}