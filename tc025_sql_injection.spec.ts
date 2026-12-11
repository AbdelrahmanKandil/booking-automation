import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_025: SQL injection payloads in credentials do not bypass authentication', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  
  // Payload 1
  await loginPage.login("' OR '1'='1", "' OR '1'='1");
  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(inventoryPage.productCards).not.toBeVisible();
  await expect(page).toHaveURL(baseUrl + '/');

  // Clear fields manually or reload
  await page.reload();

  // Payload 2
  await loginPage.login("admin' --", "password");
  await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username and password do not match any user in this service');
  await expect(inventoryPage.productCards).not.toBeVisible();
  await expect(page).toHaveURL(baseUrl + '/');
});