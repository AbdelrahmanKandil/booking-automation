import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_007: Logged in user logs out and returns to login page', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('standard_user', 'secret_sauce');
  await expect(page).toHaveURL(/.*\/inventory\.html/);

  await inventoryPage.logout();

  await expect(page).toHaveURL(baseUrl + '/');
  await expect(loginPage.usernameInput).toBeVisible();
  await expect(loginPage.usernameInput).toHaveValue('');
  await expect(loginPage.passwordInput).toBeVisible();
  await expect(loginPage.passwordInput).toHaveValue('');
  await expect(loginPage.loginButton).toBeVisible();
  await expect(inventoryPage.productCards).not.toBeVisible();
});