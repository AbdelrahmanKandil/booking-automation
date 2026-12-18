import { test, expect, Page, Locator } from '@playwright/test';

// ==========================================
// BASE PAGE OBJECT
// ==========================================
class BasePage {
  protected page: Page;
  protected baseUrl: string;

  constructor(page: Page) {
    this.page = page;
    this.baseUrl = process.env.BASE_URL ?? 'https://www.saucedemo.com';
  }

  async navigate(path: string = ''): Promise<void> {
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
    this.usernameInput = this.page.locator('[data-test="username"]');
    this.passwordInput = this.page.locator('[data-test="password"]');
    this.loginButton = this.page.locator('[data-test="login-button"]');
  }

  async open(): Promise<void> {
    await this.navigate('/');
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}

// ==========================================
// INVENTORY PAGE OBJECT
// ==========================================
class InventoryPage extends BasePage {
  private readonly productHeader: Locator;
  private readonly inventoryList: Locator;

  constructor(page: Page) {
    super(page);
    // LOCATOR: verify against the real page
    this.productHeader = this.page.getByText('Products', { exact: true });
    this.inventoryList = this.page.locator('[data-test="inventory-list"]');
  }

  async assertOnInventoryPage(): Promise<void> {
    await expect(this.page).toHaveURL(`${this.baseUrl}/inventory.html`);
    await expect(this.productHeader).toBeVisible();
    await expect(this.inventoryList).toBeVisible();
  }
}

// ==========================================
// TEST DATA DEFINITION
// ==========================================
interface LoginTestData {
  title: string;
  username: string;
  password: string;
}

const loginTestData: LoginTestData[] = [
  {
    title: 'Standard user successfully logs in with valid credentials and accesses inventory page',
    username: 'standard_user',
    password: 'secret_sauce',
  },
];

// ==========================================
// TEST SUITE
// ==========================================
test.describe('SauceDemo Authentication Suite', () => {
  for (const data of loginTestData) {
    test(data.title, async ({ page }) => {
      const loginPage = new LoginPage(page);
      const inventoryPage = new InventoryPage(page);

      // Preconditions: Browser is open at https://www.saucedemo.com, User is not authenticated
      await loginPage.open();

      // Steps: Enter standard_user in the Username field -> Enter secret_sauce in the Password field -> Click the Login button
      await loginPage.login(data.username, data.password);

      // Expected Results: User is redirected to inventory.html, inventory page displays product header and list of items
      await inventoryPage.assertOnInventoryPage();
    });
  }
});