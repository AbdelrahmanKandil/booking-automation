import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_021: Maximum length 255 character credentials fail gracefully without page crash', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();

  const longString = 'a'.repeat(255);
  const startTime = Date.now();
  await loginPage.login(longString, longString);

  await expect(loginPage.errorMessage).toBeVisible({ timeout: 5000 });
  const duration = Date.now() - startTime;
  expect(duration).toBeLessThan(5000);

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL(baseUrl + '/');
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.loginButton).toBeEnabled();
  await expect(inventoryPage.productCards).not.toBeVisible();
});