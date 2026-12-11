import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_003: Wrong username displays mismatch error and remains on login page', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('invalid_user', 'secret_sauce');

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL(baseUrl + '/');
  await expect(inventoryPage.productCards).not.toBeVisible();
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.loginButton).toBeEnabled();
});