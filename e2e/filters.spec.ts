import { expect, test } from '@playwright/test';

test('the filters are in the address', async ({ page }) => {
  await page.goto('/en');
  const cards = page.locator('main a[href*="/property/"]');
  await expect(cards).toHaveCount(6);

  await page.getByLabel('Bedrooms').selectOption('3+');
  await page.getByLabel('Price up to').selectOption('50 million');
  await expect(cards).toHaveCount(2);
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(2);
  await page.getByLabel('Order').selectOption('Cheapest');
  await expect(cards.first()).toContainText('35,000,000');
  await expect(page).toHaveURL(/\/en\?beds=3&max=50000000&sort=low$/);

  // Back from a property, and in another language.
  await cards.first().click();
  await expect(page).toHaveURL(/\/en\/property\/villa-chalong-forest$/);
  await page.goBack();
  await expect(cards).toHaveCount(2);
  await page.getByRole('link', { name: 'RU', exact: true }).click();
  await expect(page).toHaveURL(/\/ru\?beds=3/);
  await expect(cards).toHaveCount(2);

  await page.getByRole('button', { name: 'Сбросить' }).click();
  await expect(cards).toHaveCount(6);
  await expect(page).toHaveURL(/\/ru$/);
});
