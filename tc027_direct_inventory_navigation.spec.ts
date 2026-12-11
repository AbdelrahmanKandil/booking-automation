import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_027: Direct inventory navigation without login redirects to login page', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await page.goto(baseUrl + '/inventory.html');

  await expect(page).toHaveURL(baseUrl + '/');
  await expect(loginPage.usernameInput).toBeVisible();
  await expect(loginPage.passwordInput).toBeVisible();
  await expect(inventoryPage.productCards).not.toBeVisible();
  await expect(page.locator('.btn_inventory')).not.toBeVisible(); // LOCATOR: verify against the real page
});