import { test as baseTest, expect, Page, Locator } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'https://www.saucedemo.com';

function buildUrl(path: string): string {
  const base = BASE_URL.replace(/\/+$/, '').replace(/\/[^/]+\.html$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

const STANDARD_USER = {
  username: 'standard_user',
  password: 'secret_sauce',
} as const;

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';
const BACKPACK_PRICE = '$29.99';

const CHECKOUT_CUSTOMER = {
  firstName: 'Jane',
  lastName: 'Doe',
  postalCode: '90210',
} as const;

type CheckoutFieldName = 'firstName' | 'lastName' | 'postalCode';

interface CheckoutErrorCase {
  id: string;
  title: string;
  firstName: string;
  lastName: string;
  postalCode: string;
  expectedError: string;
  highlightedField: CheckoutFieldName;
}

const checkoutErrorCases: CheckoutErrorCase[] = [
  {
    id: 'TC_005',
    title: 'Empty first name on checkout displays First Name is required error',
    firstName: '',
    lastName: 'Doe',
    postalCode: '90210',
    expectedError: 'Error: First Name is required',
    highlightedField: 'firstName',
  },
  {
    id: 'TC_006',
    title: 'Empty last name on checkout displays Last Name is required error',
    firstName: 'Jane',
    lastName: '',
    postalCode: '90210',
    expectedError: 'Error: Last Name is required',
    highlightedField: 'lastName',
  },
  {
    id: 'TC_007',
    title: 'Empty postal code on checkout displays Postal Code is required error',
    firstName: 'Jane',
    lastName: 'Doe',
    postalCode: '',
    expectedError: 'Error: Postal Code is required',
    highlightedField: 'postalCode',
  },
];

abstract class BasePage {
  protected readonly page: Page;

  protected constructor(page: Page) {
    this.page = page;
  }

  protected async gotoPath(path: string): Promise<void> {
    await this.page.goto(buildUrl(path));
  }
}

class LoginPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // LOCATOR: verify against the real page
  private get usernameInput(): Locator {
    return this.page.locator('[data-test="username"], #user-name');
  }

  // LOCATOR: verify against the real page
  private get passwordInput(): Locator {
    return this.page.locator('[data-test="password"], #password');
  }

  // LOCATOR: verify against the real page
  private get loginButton(): Locator {
    return this.page.locator('[data-test="login-button"], #login-button');
  }

  async login(username: string, password: string): Promise<void> {
    await this.gotoPath('/');
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await expect(this.page).toHaveURL(/inventory\.html$/);
  }

  async loginAsStandardUser(): Promise<void> {
    await this.login(STANDARD_USER.username, STANDARD_USER.password);
  }
}

class InventoryPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // LOCATOR: verify against the real page
  private get pageTitle(): Locator {
    return this.page.locator('[data-test="title"], .title');
  }

  // LOCATOR: verify against the real page
  private get cartBadge(): Locator {
    return this.page.locator('[data-test="shopping-cart-badge"], .shopping_cart_badge');
  }

  // LOCATOR: verify against the real page
  private get cartLink(): Locator {
    return this.page.locator(
      '[data-test="shopping-cart-link"], #shopping_cart_container a, .shopping_cart_link',
    );
  }

  // LOCATOR: verify against the real page
  private get allProductButtons(): Locator {
    return this.page.locator('[data-test^="add-to-cart-"], [data-test^="remove-"]');
  }

  private slugifyProductName(productName: string): string {
    return productName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // LOCATOR: verify against the real page
  private getProductButton(productName: string): Locator {
    const slug = this.slugifyProductName(productName);
    return this.page.locator(
      `[data-test="add-to-cart-${slug}"], [data-test="remove-${slug}"]`,
    );
  }

  // LOCATOR: verify against the real page
  private getAddToCartButton(productName: string): Locator {
    const slug = this.slugifyProductName(productName);
    return this.page.locator(`[data-test="add-to-cart-${slug}"]`);
  }

  // LOCATOR: verify against the real page
  private getRemoveButton(productName: string): Locator {
    const slug = this.slugifyProductName(productName);
    return this.page.locator(`[data-test="remove-${slug}"]`);
  }

  async gotoInventory(): Promise<void> {
    await this.gotoPath('/inventory.html');
    await this.expectOnInventoryPage();
  }

  async expectOnInventoryPage(): Promise<void> {
    await expect(this.page).toHaveURL(/inventory\.html$/);
    await expect(this.pageTitle).toBeVisible();
  }

  async addProductToCart(productName: string): Promise<void> {
    await this.getAddToCartButton(productName).click();
  }

  async removeProductFromCart(productName: string): Promise<void> {
    await this.getRemoveButton(productName).click();
  }

  async clickCart(): Promise<void> {
    await this.cartLink.click();
  }

  async expectCartBadge(count: string): Promise<void> {
    await expect(this.cartBadge).toBeVisible();
    await expect(this.cartBadge).toHaveText(count);
  }

  async expectCartBadgeNotVisible(): Promise<void> {
    await expect(this.cartBadge).toBeHidden();
  }

  async expectProductButtonLabel(productName: string, label: string): Promise<void> {
    const button = this.getProductButton(productName);
    await expect(button).toBeVisible();
    await expect(button).toHaveText(label);
  }

  async expectAllProductButtonsHaveLabel(label: string): Promise<void> {
    await expect(this.allProductButtons.first()).toBeVisible();
    const count = await this.allProductButtons.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      await expect(this.allProductButtons.nth(i)).toHaveText(label);
    }
  }
}

class CartPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // LOCATOR: verify against the real page
  private get checkoutButton(): Locator {
    return this.page.locator('[data-test="checkout"], #checkout');
  }

  // LOCATOR: verify against the real page
  private get continueShoppingButton(): Locator {
    return this.page.locator('[data-test="continue-shopping"], #continue-shopping');
  }

  // LOCATOR: verify against the real page
  private get cartItems(): Locator {
    return this.page.locator('.cart_item, [data-test="cart-item"]');
  }

  // LOCATOR: verify against the real page
  private getCartItem(productName: string): Locator {
    return this.cartItems.filter({ hasText: productName });
  }

  async expectOnCartPage(): Promise<void> {
    await expect(this.page).toHaveURL(/cart\.html$/);
  }

  async clickCheckout(): Promise<void> {
    await this.checkoutButton.click();
  }

  async clickContinueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
  }

  async expectCartItemCount(count: number): Promise<void> {
    await expect(this.cartItems).toHaveCount(count);
  }

  async expectCartItemDetails(
    productName: string,
    quantity: string,
    price: string,
  ): Promise<void> {
    const item = this.getCartItem(productName);
    await expect(item).toBeVisible();

    // LOCATOR: verify against the real page
    const itemName = item.locator('.inventory_item_name, [data-test="inventory-item-name"]');
    // LOCATOR: verify against the real page
    const itemQuantity = item.locator('.cart_quantity, [data-test="cart-quantity"]');
    // LOCATOR: verify against the real page
    const itemPrice = item.locator('.inventory_item_price, [data-test="inventory-item-price"]');

    await expect(itemName).toHaveText(productName);
    await expect(itemQuantity).toHaveText(quantity);
    await expect(itemPrice).toHaveText(price);
  }

  async expectCartItemNotPresent(productName: string): Promise<void> {
    await expect(this.getCartItem(productName)).toHaveCount(0);
  }
}

class CheckoutInformationPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // LOCATOR: verify against the real page
  private get firstNameInput(): Locator {
    return this.page.locator('[data-test="first-name"], #first-name');
  }

  // LOCATOR: verify against the real page
  private get lastNameInput(): Locator {
    return this.page.locator('[data-test="last-name"], #last-name');
  }

  // LOCATOR: verify against the real page
  private get postalCodeInput(): Locator {
    return this.page.locator('[data-test="postal-code"], #postal-code');
  }

  // LOCATOR: verify against the real page
  private get continueButton(): Locator {
    return this.page.locator('[data-test="continue"], #continue');
  }

  // LOCATOR: verify against the real page
  private get errorBanner(): Locator {
    return this.page.locator('[data-test="error"]');
  }

  private getField(field: CheckoutFieldName): Locator {
    switch (field) {
      case 'firstName':
        return this.firstNameInput;
      case 'lastName':
        return this.lastNameInput;
      case 'postalCode':
        return this.postalCodeInput;
    }
  }

  async expectOnCheckoutStepOnePage(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-one\.html$/);
    await expect(this.firstNameInput).toBeVisible();
  }

  async fillCheckoutInformation(
    firstName: string,
    lastName: string,
    postalCode: string,
  ): Promise<void> {
    if (firstName) {
      await this.firstNameInput.fill(firstName);
    }
    if (lastName) {
      await this.lastNameInput.fill(lastName);
    }
    if (postalCode) {
      await this.postalCodeInput.fill(postalCode);
    }
  }

  async clickContinue(): Promise<void> {
    await this.continueButton.click();
  }

  async expectErrorMessage(expectedError: string): Promise<void> {
    await expect(this.errorBanner).toBeVisible();
    await expect(this.errorBanner).toHaveText(expectedError);
  }

  async expectFieldHighlighted(field: CheckoutFieldName): Promise<void> {
    const input = this.getField(field);
    await expect
      .poll(
        async () =>
          input.evaluate((el) => {
            const root = el as HTMLElement;
            return Boolean(
              root.classList.contains('error') ||
                root.closest('.form_group')?.classList.contains('error') ||
                root.parentElement?.className.includes('error') ||
                root.getAttribute('aria-invalid') === 'true',
            );
          }),
        { message: `Expected ${field} field to be highlighted with an error`, timeout: 5000 },
      )
      .toBeTruthy();
  }
}

class CheckoutOverviewPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // LOCATOR: verify against the real page
  private get finishButton(): Locator {
    return this.page.locator('[data-test="finish"], #finish');
  }

  // LOCATOR: verify against the real page
  private get itemTotalLabel(): Locator {
    return this.page.locator('[data-test="summary-subtotal-label"], .summary_subtotal_label');
  }

  // LOCATOR: verify against the real page
  private get taxLabel(): Locator {
    return this.page.locator('[data-test="summary-tax-label"], .summary_tax_label');
  }

  // LOCATOR: verify against the real page
  private get totalLabel(): Locator {
    return this.page.locator('[data-test="summary-total-label"], .summary_total_label');
  }

  async expectOnCheckoutOverviewPage(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-two\.html$/);
    await expect(this.finishButton).toBeVisible();
  }

  async expectOrderSummary(itemTotal: string, tax: string, total: string): Promise<void> {
    await expect(this.itemTotalLabel).toBeVisible();
    await expect(this.itemTotalLabel).toHaveText(`Item total: ${itemTotal}`);
    await expect(this.taxLabel).toHaveText(`Tax: ${tax}`);
    await expect(this.totalLabel).toHaveText(`Total: ${total}`);
  }

  async clickFinish(): Promise<void> {
    await this.finishButton.click();
  }
}

class CheckoutCompletePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // LOCATOR: verify against the real page
  private get thankYouHeader(): Locator {
    return this.page.locator('[data-test="complete-header"], .complete-header');
  }

  // LOCATOR: verify against the real page
  private get backToProductsButton(): Locator {
    return this.page.locator('[data-test="back-to-products"], #back-to-products');
  }

  async expectOnCheckoutCompletePage(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-complete\.html$/);
    await expect(this.thankYouHeader).toBeVisible();
  }

  async expectThankYouMessage(): Promise<void> {
    await expect(this.thankYouHeader).toBeVisible();
    await expect(this.thankYouHeader).toHaveText('Thank you for your order!');
  }

  async clickBackToProducts(): Promise<void> {
    await this.backToProductsButton.click();
  }
}

interface SaucedemoPages {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutInformationPage: CheckoutInformationPage;
  checkoutOverviewPage: CheckoutOverviewPage;
  checkoutCompletePage: CheckoutCompletePage;
}

const test = baseTest.extend<SaucedemoPages>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutInformationPage: async ({ page }, use) => {
    await use(new CheckoutInformationPage(page));
  },
  checkoutOverviewPage: async ({ page }, use) => {
    await use(new CheckoutOverviewPage(page));
  },
  checkoutCompletePage: async ({ page }, use) => {
    await use(new CheckoutCompletePage(page));
  },
});

test.use({ viewport: { width: 1920, height: 1080 } });

test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    let screenshot: Buffer | null = null;
    try {
      screenshot = await page.screenshot({ fullPage: true });
    } catch {
      screenshot = null;
    }
    if (screenshot) {
      await testInfo.attach('screenshot-on-failure', {
        body: screenshot,
        contentType: 'image/png',
      });
    }
  }
});

test.describe('Sauce Demo purchase flow', () => {
  test('TC_001: Add single Sauce Labs Backpack on inventory page updates badge to 1 and button to Remove', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.loginAsStandardUser();
    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.expectProductButtonLabel(BACKPACK, 'Add to cart');

    await inventoryPage.addProductToCart(BACKPACK);

    await inventoryPage.expectCartBadge('1');
    await inventoryPage.expectProductButtonLabel(BACKPACK, 'Remove');
  });

  test('TC_002: Open cart after adding Backpack displays product name quantity 1 and price $29.99', async ({
    loginPage,
    inventoryPage,
    cartPage,
  }) => {
    await loginPage.loginAsStandardUser();
    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.addProductToCart(BACKPACK);

    await inventoryPage.clickCart();
    await cartPage.expectOnCartPage();
    await cartPage.expectCartItemDetails(BACKPACK, '1', BACKPACK_PRICE);
  });

  test('TC_003: Complete checkout information displays overview with item total tax and total for Backpack', async ({
    loginPage,
    inventoryPage,
    cartPage,
    checkoutInformationPage,
    checkoutOverviewPage,
  }) => {
    await loginPage.loginAsStandardUser();
    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.addProductToCart(BACKPACK);

    await inventoryPage.clickCart();
    await cartPage.expectOnCartPage();
    await cartPage.clickCheckout();

    await checkoutInformationPage.expectOnCheckoutStepOnePage();
    await checkoutInformationPage.fillCheckoutInformation(
      CHECKOUT_CUSTOMER.firstName,
      CHECKOUT_CUSTOMER.lastName,
      CHECKOUT_CUSTOMER.postalCode,
    );
    await checkoutInformationPage.clickContinue();

    await checkoutOverviewPage.expectOnCheckoutOverviewPage();
    await checkoutOverviewPage.expectOrderSummary('$29.99', '$2.40', '$32.39');
  });

  test('TC_004: Click Finish on overview displays thank you confirmation and empties the cart', async ({
    loginPage,
    inventoryPage,
    cartPage,
    checkoutInformationPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await loginPage.loginAsStandardUser();
    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.addProductToCart(BACKPACK);

    await inventoryPage.clickCart();
    await cartPage.expectOnCartPage();
    await cartPage.clickCheckout();

    await checkoutInformationPage.expectOnCheckoutStepOnePage();
    await checkoutInformationPage.fillCheckoutInformation(
      CHECKOUT_CUSTOMER.firstName,
      CHECKOUT_CUSTOMER.lastName,
      CHECKOUT_CUSTOMER.postalCode,
    );
    await checkoutInformationPage.clickContinue();

    await checkoutOverviewPage.expectOnCheckoutOverviewPage();
    await checkoutOverviewPage.expectOrderSummary('$29.99', '$2.40', '$32.39');
    await checkoutOverviewPage.clickFinish();

    await checkoutCompletePage.expectOnCheckoutCompletePage();
    await checkoutCompletePage.expectThankYouMessage();

    await checkoutCompletePage.clickBackToProducts();
    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.expectCartBadgeNotVisible();
    await inventoryPage.expectAllProductButtonsHaveLabel('Add to cart');
  });

  for (const checkoutCase of checkoutErrorCases) {
    test(`${checkoutCase.id}: ${checkoutCase.title}`, async ({
      loginPage,
      inventoryPage,
      cartPage,
      checkoutInformationPage,
    }) => {
      await loginPage.loginAsStandardUser();
      await inventoryPage.expectOnInventoryPage();
      await inventoryPage.addProductToCart(BACKPACK);

      await inventoryPage.clickCart();
      await cartPage.expectOnCartPage();
      await cartPage.clickCheckout();

      await checkoutInformationPage.expectOnCheckoutStepOnePage();
      await checkoutInformationPage.fillCheckoutInformation(
        checkoutCase.firstName,
        checkoutCase.lastName,
        checkoutCase.postalCode,
      );
      await checkoutInformationPage.clickContinue();

      await checkoutInformationPage.expectErrorMessage(checkoutCase.expectedError);
      await checkoutInformationPage.expectOnCheckoutStepOnePage();
      await checkoutInformationPage.expectFieldHighlighted(checkoutCase.highlightedField);
    });
  }

  test('TC_008: Remove one of two cart products decrements badge from 2 to 1 and removes line item', async ({
    loginPage,
    inventoryPage,
    cartPage,
  }) => {
    await loginPage.loginAsStandardUser();
    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.addProductToCart(BACKPACK);
    await inventoryPage.addProductToCart(BIKE_LIGHT);
    await inventoryPage.expectCartBadge('2');

    await inventoryPage.removeProductFromCart(BIKE_LIGHT);
    await inventoryPage.expectCartBadge('1');

    await inventoryPage.clickCart();
    await cartPage.expectOnCartPage();
    await cartPage.expectCartItemCount(1);
    await cartPage.expectCartItemDetails(BACKPACK, '1', BACKPACK_PRICE);
    await cartPage.expectCartItemNotPresent(BIKE_LIGHT);

    await cartPage.clickContinueShopping();
    await inventoryPage.expectOnInventoryPage();
    await inventoryPage.expectCartBadge('1');
    await inventoryPage.expectProductButtonLabel(BIKE_LIGHT, 'Add to cart');
    await inventoryPage.expectProductButtonLabel(BACKPACK, 'Remove');
  });
});