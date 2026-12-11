import { Page, Locator } from '@playwright/test';

export class InventoryPage {
  readonly page: Page;
  readonly productCards: Locator;
  readonly shoppingCartIcon: Locator;
  readonly hamburgerMenuButton: Locator;
  readonly logoutLink: Locator;
  readonly pageHeading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.productCards = page.locator('.inventory_item');
    this.shoppingCartIcon = page.locator('.shopping_cart_link');
    this.hamburgerMenuButton = page.locator('#react-burger-menu-btn');
    this.logoutLink = page.locator('#logout_sidebar_link');
    this.pageHeading = page.locator('.title');
  }

  async logout() {
    await this.hamburgerMenuButton.click();
    await this.logoutLink.click();
  }
}