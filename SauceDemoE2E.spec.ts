import { test as baseTest, expect, type Locator, type Page } from '@playwright/test';

const BASE_URL = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');
const SAUCE_USERNAME = process.env.SAUCE_USERNAME ?? 'standard_user';
const SAUCE_PASSWORD = process.env.SAUCE_PASSWORD ?? 'secret_sauce';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';
const BACKPACK_PRICE = '$29.99';

interface CheckoutInformation {
  firstName: string;
  lastName: string;
  postalCode: string;
}

type CheckoutField = 'firstName' | 'lastName' | 'postalCode';

interface CheckoutTotals {
  itemTotal: string;
  tax: string;
  total: string;
}

interface CheckoutValidationCase {
  title: string;
  firstName: string;
  lastName: string;
  postalCode: string;
  invalidField: CheckoutField;
  expectedError: string;
}

const VALID_CHECKOUT_INFORMATION: CheckoutInformation = {
  firstName: 'Jane',
  lastName: 'Doe',
  postalCode: '90210',
};

const checkoutValidationCases: CheckoutValidationCase[] = [
  {
    title: 'TC_005: Empty first name on checkout displays First Name is required error',
    firstName: '',
    lastName: 'Doe',
    postalCode: '90210',
    invalidField: 'firstName',
    expectedError: 'Error: First Name is required',
  },
  {
    title: 'TC_006: Empty last name on checkout displays Last Name is required error',
    firstName: 'Jane',
    lastName: '',
    postalCode: '90210',
    invalidField: 'lastName',
    expectedError: 'Error: Last Name is required',
  },
  {
    title: 'TC_007: Empty postal code on checkout displays Postal Code is required error',
    firstName: 'Jane',
    lastName: 'Doe',
    postalCode: '',
    invalidField: 'postalCode',
    expectedError: 'Error: Postal Code is required',
  },
];

class ShoppingCartHeader {
  readonly cartLink: Locator;
  readonly cartBadge: Locator;

  constructor(page: Page) {
    this.cartLink = page.locator('[data-test="shopping-cart-link"], .shopping_cart_link');
    this.cartBadge = page.locator('[data-test="shopping-cart-badge"], .shopping_cart_badge'); // LOCATOR: verify against the real page
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  async expectBadge(expectedCount: number): Promise<void> {
    await expect(this.cartBadge).toBeVisible();
    await expect(this.cartBadge).toHaveText(String(expectedCount));
  }

  async expectBadgeNotVisible(): Promise<void> {
    await expect(this.cartBadge).not.toBeVisible();
  }
}

class BasePage {
  protected readonly page: Page;
  readonly header: ShoppingCartHeader;

  constructor(page: Page) {
    this.page = page;
    this.header = new ShoppingCartHeader(page);
  }

  protected async goto(path: string): Promise<void> {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    await this.page.goto(`${BASE_URL}${normalizedPath}`);
  }

  protected async expectUrlContains(urlPart: string): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(urlPart));
  }
}

class LoginPage extends BasePage {
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.locator('[data-test="username"], #user-name');
    this.passwordInput = page.locator('[data-test="password"], #password');
    this.loginButton = page.locator('[data-test="login-button"], #login-button');
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async loginAsStandardUser(): Promise<void> {
    await this.goto('/');
    await this.login(SAUCE_USERNAME, SAUCE_PASSWORD);
  }
}

class InventoryPage extends BasePage {
  private readonly inventoryList: Locator;

  constructor(page: Page) {
    super(page);
    this.inventoryList = page.locator('.inventory_list, [data-test="inventory-list"]');
  }

  inventoryItem(productName: string): Locator {
    // LOCATOR: verify against the real page
    return this.page.locator('.inventory_item, [data-test="inventory-item"]', {
      hasText: productName,
    });
  }

  productButton(productName: string): Locator {
    return this.inventoryItem(productName).locator('button');
  }

  async verifyLoaded(): Promise<void> {
    await this.expectUrlContains('inventory.html');
    await expect(this.inventoryList).toBeVisible();
  }

  async openInventory(): Promise<void> {
    await this.goto('/inventory.html');
    await this.verifyLoaded();
  }

  async addToCart(productName: string): Promise<void> {
    await this.productButton(productName).click();
  }

  async removeFromCart(productName: string): Promise<void> {
    await this.productButton(productName).click();
  }

  async expectButtonLabel(productName: string, expectedLabel: string): Promise<void> {
    await expect(this.productButton(productName)).toHaveText(expectedLabel);
  }

  async expectAllProductButtonsAddToCart(): Promise<void> {
    const productButtons = this.inventoryList.locator('button');
    await expect(productButtons.first()).toBeVisible();
    const buttonCount = await productButtons.count();
    expect(buttonCount).toBeGreaterThan(0);
    for (let index = 0; index < buttonCount; index += 1) {
      await expect(productButtons.nth(index)).toHaveText('Add to cart');
    }
  }
}

class CartPage extends BasePage {
  private readonly cartList: Locator;
  private readonly checkoutButton: Locator;
  private readonly continueShoppingButton: Locator;

  constructor(page: Page) {
    super(page);
    this.cartList = page.locator('.cart_list, [data-test="cart-list"]');
    this.checkoutButton = page.locator('[data-test="checkout"]');
    this.continueShoppingButton = page.locator('[data-test="continue-shopping"]');
  }

  cartItems(): Locator {
    // LOCATOR: verify against the real page
    return this.page.locator('.cart_item, [data-test="cart-item"]');
  }

  cartItem(productName: string): Locator {
    // LOCATOR: verify against the real page
    return this.page.locator('.cart_item, [data-test="cart-item"]', {
      hasText: productName,
    });
  }

  private quantityLocator(productName: string): Locator {
    // LOCATOR: verify against the real page
    return this.cartItem(productName).locator('.cart_quantity, [data-test="cart-quantity"]');
  }

  private priceLocator(productName: string): Locator {
    // LOCATOR: verify against the real page
    return this.cartItem(productName).locator(
      '.inventory_item_price, .cart_item_price, [data-test="inventory-item-price"]',
    );
  }

  async verifyLoaded(): Promise<void> {
    await this.expectUrlContains('cart.html');
    await expect(this.cartList).toBeVisible();
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
  }

  async continueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
  }

  async expectCartItem(productName: string, quantity: number, price: string): Promise<void> {
    const item = this.cartItem(productName);
    await expect(item).toBeVisible();
    await expect(item.getByText(productName, { exact: true })).toBeVisible();
    await expect(this.quantityLocator(productName)).toHaveText(String(quantity));
    await expect(this.priceLocator(productName)).toHaveText(price);
  }

  async expectOnlyCartItem(productName: string, quantity: number, price: string): Promise<void> {
    await expect(this.cartItems()).toHaveCount(1);
    await this.expectCartItem(productName, quantity, price);
  }

  async expectCartItemAbsent(productName: string): Promise<void> {
    await expect(this.cartItem(productName)).toHaveCount(0);
  }
}

class CheckoutInformationPage extends BasePage {
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly postalCodeInput: Locator;
  private readonly continueButton: Locator;
  private readonly errorBanner: Locator;

  constructor(page: Page) {
    super(page);
    this.firstNameInput = page.locator('[data-test="firstName"], input[placeholder="First Name"]');
    this.lastNameInput = page.locator('[data-test="lastName"], input[placeholder="Last Name"]');
    this.postalCodeInput = page.locator('[data-test="postalCode"]');
    this.continueButton = page.locator('[data-test="continue"], #continue');
    this.errorBanner = page.locator('[data-test="error"]');
  }

  private fieldLocator(field: CheckoutField): Locator {
    switch (field) {
      case 'firstName':
        return this.firstNameInput;
      case 'lastName':
        return this.lastNameInput;
      case 'postalCode':
        return this.postalCodeInput;
    }
  }

  async verifyOnCheckoutStepOne(): Promise<void> {
    await this.expectUrlContains('checkout-step-one.html');
    await expect(this.firstNameInput).toBeVisible();
  }

  async fillInformation(information: CheckoutInformation): Promise<void> {
    await this.firstNameInput.fill(information.firstName);
    await this.lastNameInput.fill(information.lastName);
    await this.postalCodeInput.fill(information.postalCode);
  }

  async clickContinue(): Promise<void> {
    await this.continueButton.click();
  }

  async expectError(expectedError: string): Promise<void> {
    await expect(this.errorBanner).toBeVisible();
    await expect(this.errorBanner).toContainText(expectedError);
  }

  async expectFieldError(field: CheckoutField): Promise<void> {
    const fieldLocator = this.fieldLocator(field);
    await expect(fieldLocator).toBeVisible();
    await expect
      .poll(async () =>
        fieldLocator.evaluate(
          (element) =>
            element.classList.contains('error') ||
            element.closest('.form_group')?.classList.contains('error') === true ||
            element.getAttribute('aria-invalid') === 'true',
        ),
      )
      .toBe(true);
  }
}

class CheckoutOverviewPage extends BasePage {
  private readonly itemTotalLabel: Locator;
  private readonly taxLabel: Locator;
  private readonly totalLabel: Locator;
  private readonly finishButton: Locator;

  constructor(page: Page) {
    super(page);
    this.itemTotalLabel = page.locator('.summary_subtotal_label, [data-test="subtotal-label"]');
    this.taxLabel = page.locator('.summary_tax_label, [data-test="tax-label"]');
    this.totalLabel = page.locator('.summary_total_label, [data-test="total-label"]');
    this.finishButton = page.locator('[data-test="finish"]');
  }

  async verifyLoaded(): Promise<void> {
    await this.expectUrlContains('checkout-step-two.html');
    await expect(this.finishButton).toBeVisible();
  }

  async clickFinish(): Promise<void> {
    await this.finishButton.click();
  }

  async expectTotals(totals: CheckoutTotals): Promise<void> {
    await expect(this.itemTotalLabel).toHaveText(`Item total: ${totals.itemTotal}`);
    await expect(this.taxLabel).toHaveText(`Tax: ${totals.tax}`);
    await expect(this.totalLabel).toHaveText(`Total: ${totals.total}`);
  }
}

class CheckoutCompletePage extends BasePage {
  private readonly confirmationHeading: Locator;
  private readonly backHomeButton: Locator;

  constructor(page: Page) {
    super(page);
    this.confirmationHeading = page.getByRole('heading', {
      name: 'Thank you for your order!',
    });
    this.backHomeButton = page.locator('[data-test="back-to-products"]'); // LOCATOR: verify against the real page
  }

  async expectThankYouConfirmation(): Promise<void> {
    await this.expectUrlContains('checkout-complete.html');
    await expect(this.confirmationHeading).toBeVisible();
  }

  async backHome(): Promise<void> {
    await this.backHomeButton.click();
  }
}

baseTest.describe('SauceDemo E2E', () => {
  baseTest.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginAsStandardUser();
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.verifyLoaded();
  });

  baseTest('TC_001: Standard user login lands on inventory page', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.verifyLoaded();
    await inventoryPage.header.expectBadgeNotVisible();
  });

  baseTest('TC_002: Inventory page loads with all Add to cart buttons', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.openInventory();
    await expect(inventoryPage.inventoryItem(BACKPACK)).toBeVisible();
    await expect(inventoryPage.inventoryItem(BIKE_LIGHT)).toBeVisible();
    await inventoryPage.expectAllProductButtonsAddToCart();
  });

  baseTest('TC_003: Adding backpack to cart shows badge and cart item details', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);

    await inventoryPage.addToCart(BACKPACK);
    await inventoryPage.expectButtonLabel(BACKPACK, 'Remove');
    await inventoryPage.header.expectBadge(1);

    await inventoryPage.header.openCart();
    await cartPage.verifyLoaded();
    await cartPage.expectOnlyCartItem(BACKPACK, 1, BACKPACK_PRICE);
  });

  baseTest('TC_004: Removing backpack from inventory clears cart', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);

    await inventoryPage.addToCart(BACKPACK);
    await inventoryPage.header.expectBadge(1);

    await inventoryPage.removeFromCart(BACKPACK);
    await inventoryPage.expectButtonLabel(BACKPACK, 'Add to cart');
    await inventoryPage.header.expectBadgeNotVisible();

    await inventoryPage.header.openCart();
    await cartPage.verifyLoaded();
    await cartPage.expectCartItemAbsent(BACKPACK);
    await expect(cartPage.cartItems()).toHaveCount(0);

    await cartPage.continueShopping();
    await inventoryPage.verifyLoaded();
  });

  for (const validationCase of checkoutValidationCases) {
    baseTest(validationCase.title, async ({ page }) => {
      const inventoryPage = new InventoryPage(page);
      const cartPage = new CartPage(page);
      const checkoutInformationPage = new CheckoutInformationPage(page);

      await inventoryPage.addToCart(BACKPACK);
      await inventoryPage.header.openCart();
      await cartPage.verifyLoaded();
      await cartPage.proceedToCheckout();
      await checkoutInformationPage.verifyOnCheckoutStepOne();
      await checkoutInformationPage.fillInformation({
        firstName: validationCase.firstName,
        lastName: validationCase.lastName,
        postalCode: validationCase.postalCode,
      });
      await checkoutInformationPage.clickContinue();
      await checkoutInformationPage.expectError(validationCase.expectedError);
      await checkoutInformationPage.expectFieldError(validationCase.invalidField);
    });
  }

  baseTest('TC_008: Successful checkout with backpack shows thank you confirmation', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);
    const checkoutInformationPage = new CheckoutInformationPage(page);
    const checkoutOverviewPage = new CheckoutOverviewPage(page);
    const checkoutCompletePage = new CheckoutCompletePage(page);

    await inventoryPage.addToCart(BACKPACK);
    await inventoryPage.header.openCart();
    await cartPage.verifyLoaded();
    await cartPage.expectOnlyCartItem(BACKPACK, 1, BACKPACK_PRICE);

    await cartPage.proceedToCheckout();
    await checkoutInformationPage.verifyOnCheckoutStepOne();
    await checkoutInformationPage.fillInformation(VALID_CHECKOUT_INFORMATION);
    await checkoutInformationPage.clickContinue();

    await checkoutOverviewPage.verifyLoaded();
    await checkoutOverviewPage.expectTotals({
      itemTotal: '$29.99',
      tax: '$2.40',
      total: '$32.39',
    });
    await checkoutOverviewPage.clickFinish();

    await checkoutCompletePage.expectThankYouConfirmation();
    await checkoutCompletePage.backHome();
    await inventoryPage.verifyLoaded();
  });

  baseTest('TC_009: Successful checkout with backpack and bike light shows correct totals', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    const cartPage = new CartPage(page);
    const checkoutInformationPage = new CheckoutInformationPage(page);
    const checkoutOverviewPage = new CheckoutOverviewPage(page);
    const checkoutCompletePage = new CheckoutCompletePage(page);

    await inventoryPage.addToCart(BACKPACK);
    await inventoryPage.addToCart(BIKE_LIGHT);
    await inventoryPage.header.expectBadge(2);

    await inventoryPage.header.openCart();
    await cartPage.verifyLoaded();
    await cartPage.expectCartItem(BACKPACK, 1, BACKPACK_PRICE);
    await cartPage.expectCartItem(BIKE_LIGHT, 1, '$9.99');

    await cartPage.proceedToCheckout();
    await checkoutInformationPage.verifyOnCheckoutStepOne();
    await checkoutInformationPage.fillInformation(VALID_CHECKOUT_INFORMATION);
    await checkoutInformationPage.clickContinue();

    await checkoutOverviewPage.verifyLoaded();
    await checkoutOverviewPage.expectTotals({
      itemTotal: '$39.98',
      tax: '$3.20',
      total: '$43.18',
    });
    await checkoutOverviewPage.clickFinish();
    await checkoutCompletePage.expectThankYouConfirmation();
  });
});