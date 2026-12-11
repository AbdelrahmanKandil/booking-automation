import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_019: Whitespace only credentials do not authenticate', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('   ', '   ');

  await expect(loginPage.errorMessage).toBeVisible();
  const errorText = await loginPage.errorMessage.textContent();
  const isValidError = errorText?.includes('Username is required') || errorText?.includes('Username and password do not match any user in this service');
  expect(isValidError).toBeTruthy();

  await expect(page).toHaveURL(baseUrl + '/');
  await expect(inventoryPage.productCards).not.toBeVisible();
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.loginButton).toBeEnabled();
});