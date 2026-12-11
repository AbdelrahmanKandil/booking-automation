import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_006: Empty password displays Password is required error', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('standard_user', '');

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Password is required');
  await expect(page).toHaveURL(baseUrl + '/');
  await expect(inventoryPage.productCards).not.toBeVisible();
});