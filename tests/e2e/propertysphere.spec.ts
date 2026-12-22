import { expect, test } from '@playwright/test';

test.describe('PropertySphere E2E Critical Flows', () => {
  test('landing page, search page, and login page render cleanly', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('PropertySphere')).toBeVisible();
    await page.getByRole('link', { name: 'Search Properties' }).click();
    await expect(page.getByRole('heading', { name: 'Property Search' })).toBeVisible();
  });

  test('owner login and dashboard navigation', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Owner' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByRole('heading', { name: 'Owner Portfolio Dashboard' })).toBeVisible();
  });
});
