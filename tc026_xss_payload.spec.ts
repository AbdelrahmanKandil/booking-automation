import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

test('TC_026: XSS payload in username is treated as literal text and is not executed', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventoryPage = new InventoryPage(page);

  let dialogTriggered = false;
  page.on('dialog', async dialog => {
    dialogTriggered = true;
    await dialog.dismiss();
  });

  await loginPage.goto();
  await loginPage.login('<script>alert(1)</script>', 'secret_sauce');

  // Wait 3 seconds to observe if any dialog pops up
  await page.waitForTimeout(3000);

  expect(dialogTriggered).toBeFalsy();
  await expect(loginPage.errorMessage).toBeVisible();
  await expect(inventoryPage.productCards).not.toBeVisible();
});