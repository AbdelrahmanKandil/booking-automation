import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_001: Valid standard_user login lands on inventory page with products', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);

  await loginPage.goto();
  await loginPage.login('standard_user', 'secret_sauce');

  await expect(page).toHaveURL(/.*\/inventory\.html/);
  await expect(inventoryPage.pageHeading).toHaveText('Products');
  await expect(inventoryPage.productCards).toHaveCount(6);
  await expect(inventoryPage.shoppingCartIcon).toBeVisible();
  await expect(inventoryPage.hamburgerMenuButton).toBeVisible();
});