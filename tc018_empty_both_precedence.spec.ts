import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_018: Both fields empty displays Username is required with precedence over password', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('', '');

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username is required');

  await loginPage.loginButton.click();

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username is required');
  await expect(page).toHaveURL(baseUrl + '/');
  await expect(inventoryPage.productCards).not.toBeVisible();
});