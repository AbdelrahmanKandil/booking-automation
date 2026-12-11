import { test, expect } from '@playwright/test';
import { LoginPage } from './LoginPage';

test('TC_028: Password is masked and secret_sauce is absent from URL and error response', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const baseUrl = (process.env.BASE_URL ?? 'https://www.saucedemo.com').replace(/\/+$/, '');

  await loginPage.goto();

  const inputType = await loginPage.getPasswordType();
  expect(inputType).toBe('password');

  await loginPage.usernameInput.fill('invalid_user');
  await loginPage.passwordInput.fill('secret_sauce');

  // Verify it's represented as password type visually / in DOM attribute
  expect(await loginPage.getPasswordType()).toBe('password');

  // Submit incorrect attempt to inspect error response/URL
  await loginPage.loginButton.click();
  await expect(loginPage.errorMessage).toBeVisible();

  const currentUrl = page.url();
  expect(currentUrl).not.toContain('secret_sauce');

  const errorText = await loginPage.errorMessage.textContent();
  expect(errorText).not.toContain('secret_sauce');
  expect(currentUrl).toBe(baseUrl + '/');
});