import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_005: Empty username displays Username is required error', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('', 'secret_sauce');

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username is required');
  await expect(page).toHaveURL(baseUrl + '/');
  await expect(inventoryPage.productCards).not.toBeVisible();
});