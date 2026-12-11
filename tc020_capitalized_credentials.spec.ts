import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_020: Capitalized username and password are rejected as case sensitive mismatch', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('Standard_User', 'Secret_Sauce');

  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(page).toHaveURL(baseUrl + '/');
  await expect(inventoryPage.productCards).not.toBeVisible();
});