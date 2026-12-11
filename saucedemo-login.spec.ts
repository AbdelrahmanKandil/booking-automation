import { test, expect, Page, BrowserContext } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'https://www.saucedemo.com';

/**
 * Base page class providing common functionality
 */
abstract class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(path: string = ''): Promise<void> {
    await this.page.goto(`${BASE_URL}${path}`);
  }

  async waitForURL(urlPattern: string | RegExp): Promise<void> {
    await this.page.waitForURL(urlPattern);
  }

  async takeScreenshot(name: string): Promise<void> {
    await this.page.screenshot({ path: `test-results/${name}-${Date.now()}.png`, fullPage: true });
  }
}

/**
 * Login Page Object
 */
class LoginPage extends BasePage {
  // Locators
  readonly usernameInput = this.page.getByPlaceholder('Username');
  readonly passwordInput = this.page.getByPlaceholder('Password');
  readonly loginButton = this.page.getByRole('button', { name: 'Login' });
  readonly errorMessage = this.page.locator('[data-test="error"]');
  readonly errorButton = this.page.getByRole('button', { name: 'Error' });

  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<void> {
    await this.goto('/');
  }

  async fillUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async fillPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  async login(username: string, password: string): Promise<void> {
    await this.fillUsername(username);
    await this.fillPassword(password);
    await this.clickLogin();
  }

  async getErrorText(): Promise<string> {
    await expect(this.errorMessage).toBeVisible();
    return (await this.errorMessage.textContent()) ?? '';
  }

  async isErrorVisible(): Promise<boolean> {
    return await this.errorMessage.isVisible();
  }

  async clearError(): Promise<void> {
    if (await this.errorButton.isVisible()) {
      await this.errorButton.click();
    }
  }
}

/**
 * Inventory Page Object
 */
class InventoryPage extends BasePage {
  // Locators
  readonly inventoryContainer = this.page.locator('[data-test="inventory-container"]');
  readonly productCards = this.page.locator('[data-test="inventory-item"]');
  readonly cartIcon = this.page.locator('[data-test="shopping-cart-link"]');
  readonly cartBadge = this.page.locator('[data-test="shopping-cart-badge"]');
  readonly menuButton = this.page.getByRole('button', { name: 'Open Menu' });

  constructor(page: Page) {
    super(page);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/inventory\.html$/);
    await expect(this.inventoryContainer).toBeVisible();
  }

  async getProductCount(): Promise<number> {
    return await this.productCards.count();
  }

  async clickCart(): Promise<void> {
    await this.cartIcon.click();
  }

  async getCartBadgeCount(): Promise<number> {
    if (await this.cartBadge.isVisible()) {
      const text = await this.cartBadge.textContent();
      return parseInt(text ?? '0', 10);
    }
    return 0;
  }
}

/**
 * Cart Page Object
 */
class CartPage extends BasePage {
  // Locators
  readonly cartContainer = this.page.locator('[data-test="cart-container"]');
  readonly cartList = this.page.locator('[data-test="cart-list"]');
  readonly continueShoppingButton = this.page.getByRole('button', { name: 'Continue Shopping' });
  readonly checkoutButton = this.page.getByRole('button', { name: 'Checkout' });

  constructor(page: Page) {
    super(page);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/cart\.html$/);
    await expect(this.cartContainer).toBeVisible();
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }
}

/**
 * Test Data Interface
 */
interface LoginTestCase {
  id: string;
  title: string;
  username: string;
  password: string;
  expectSuccess: boolean;
  expectedError?: string;
  expectedUrlPattern?: string | RegExp;
}

/**
 * Test Data - Data-driven approach
 */
const loginTestCases: LoginTestCase[] = [
  {
    id: 'TC_001',
    title: 'Valid user logs in and reaches the inventory',
    username: 'standard_user',
    password: 'secret_sauce',
    expectSuccess: true,
    expectedUrlPattern: /\/inventory\.html$/
  },
  {
    id: 'TC_002',
    title: 'Wrong password shows mismatch error and keeps user on login',
    username: 'standard_user',
    password: 'wrong_pass_123',
    expectSuccess: false,
    expectedError: 'Epic sadface: Username and password do not match any user in this service',
    expectedUrlPattern: /saucedemo\.com/
  },
  {
    id: 'TC_003',
    title: 'Locked out user is refused with locked out error',
    username: 'locked_out_user',
    password: 'secret_sauce',
    expectSuccess: false,
    expectedError: 'Epic sadface: Sorry, this user has been locked out.',
    expectedUrlPattern: /saucedemo\.com/
  },
  {
    id: 'TC_004',
    title: 'Empty password shows password required error',
    username: 'standard_user',
    password: '',
    expectSuccess: false,
    expectedError: 'Epic sadface: Password is required',
    expectedUrlPattern: /saucedemo\.com/
  },
  {
    id: 'TC_006',
    title: 'Username validation blocks submit when field is blank',
    username: '',
    password: 'secret_sauce',
    expectSuccess: false,
    expectedError: 'Epic sadface: Username is required',
    expectedUrlPattern: /saucedemo\.com/
  }
];

// ============================================
// TEST SUITE
// ============================================

test.describe('SauceDemo Login Tests', () => {
  let context: BrowserContext;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });
  });

  test.afterAll(async () => {
    await context.close();
  });

  // ---------------------------------------------------------
  // Data-driven login tests (TC_001, TC_002, TC_003, TC_004, TC_006)
  // ---------------------------------------------------------
  for (const testCase of loginTestCases) {
    test(`${testCase.id}: ${testCase.title}`, async () => {
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      const inventoryPage = new InventoryPage(page);

      try {
        // Preconditions: Login page is open
        await loginPage.open();
        await expect(page).toHaveURL(BASE_URL + '/');

        // Steps: Enter credentials and click login
        if (testCase.username) {
          await loginPage.fillUsername(testCase.username);
        }
        if (testCase.password !== undefined) {
          await loginPage.fillPassword(testCase.password);
        }
        await loginPage.clickLogin();

        // Expected Results
        if (testCase.expectSuccess) {
          // TC_001: Successful login
          await inventoryPage.expectLoaded();
          
          // Six product cards are displayed with name, price and Add to cart
          const productCount = await inventoryPage.getProductCount();
          expect(productCount).toBe(6);
          
          // Verify each product card has name, price, and add to cart button
          for (let i = 0; i < productCount; i++) {
            const card = inventoryPage.productCards.nth(i);
            await expect(card.locator('[data-test="inventory-item-name"]')).toBeVisible();
            await expect(card.locator('[data-test="inventory-item-price"]')).toBeVisible();
            await expect(card.getByRole('button', { name: 'Add to cart' })).toBeVisible();
          }
        } else {
          // TC_002, TC_003, TC_004, TC_006: Failed login scenarios
          // Error message is displayed
          await expect(loginPage.errorMessage).toBeVisible();
          const errorText = await loginPage.getErrorText();
          expect(errorText).toBe(testCase.expectedError);
          
          // URL still ends with saucedemo.com (login page)
          await expect(page).toHaveURL(testCase.expectedUrlPattern!);
          
          // No inventory is shown / user stays on login page
          await expect(page).not.toHaveURL(/\/inventory\.html$/);
        }
      } catch (error) {
        await loginPage.takeScreenshot(`failed-${testCase.id}`);
        throw error;
      } finally {
        await page.close();
      }
    });
  }

  // ---------------------------------------------------------
  // TC_005: Session from login carries into the cart page
  // ---------------------------------------------------------
  test('TC_005: Session from login carries into the cart page', async () => {
    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);

    try {
      // Preconditions: standard_user can log in
      await loginPage.open();
      await loginPage.login('standard_user', 'secret_sauce');
      
      // Verify successful login
      await inventoryPage.expectLoaded();

      // Steps: Click the cart icon in the header
      await inventoryPage.clickCart();
      
      // Verify cart page loads
      await cartPage.expectLoaded();

      // Steps: Reload the cart page
      await cartPage.reload();

      // Expected Results: Cart page loads without a redirect to login
      await cartPage.expectLoaded();
      
      // Session cookie is still valid after reload (verified by not being redirected to login)
      await expect(page).not.toHaveURL(BASE_URL + '/');
      await expect(page).toHaveURL(/\/cart\.html$/);
    } catch (error) {
      await loginPage.takeScreenshot('failed-TC_005');
      throw error;
    } finally {
      await page.close();
    }
  });
});

test.describe.configure({ retries: process.env.CI ? 2 : 0 });