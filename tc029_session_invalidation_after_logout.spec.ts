import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_029: Session is invalidated after logout when returning to inventory via history and refresh', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();
  await loginPage.login('standard_user', 'secret_sauce');
  await expect(page).toHaveURL(/.*\/inventory\.html/);

  // Confirm cookie presence before logout
  const cookiesBeforeLogout = await page.context().cookies();
  const sessionCookie = cookiesBeforeLogout.find(c => c.name === 'session-username' || c.name.includes('session') || c.name.includes('sauce')); // LOCATOR: verify against the real page cookie names if needed
  
  await inventoryPage.logout();
  await expect(page).toHaveURL(baseUrl + '/');

  // Go back via browser history
  await page.goBack();
  // Refresh the page
  await page.reload();

  await expect(page).toHaveURL(baseUrl + '/');
  await expect(loginPage.usernameInput).toBeVisible();
});