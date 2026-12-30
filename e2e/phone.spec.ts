import { expect, test } from '@playwright/test';

let tiles = 0;

test.beforeEach(async ({ context }) => {
  tiles = 0;
  await context.route('https://tile.openstreetmap.org/**', (route) => {
    tiles++;
    return route.abort();
  });
});

test('on a phone the homes come before the map', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en');
  const photos = page.locator('main a[href*="/property/"] img');
  await expect(photos).toHaveCount(6);
  await expect(photos.first()).toBeInViewport({ ratio: 0.5 });
  // The others wait until the visitor comes near them.
  await expect(photos.first()).not.toHaveAttribute('loading', 'lazy');
  await expect(photos.nth(1)).toHaveAttribute('loading', 'lazy');

  await page.waitForLoadState('networkidle');
  expect(tiles).toBe(0);
  await expect(page.locator('.leaflet-container')).toHaveCount(0);

  await page.getByRole('link', { name: 'On the map' }).click();
  await expect(page.locator('.leaflet-container')).toBeInViewport({
    ratio: 0.9,
  });
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(6);
  await expect.poll(() => tiles).toBeGreaterThan(0);
});

test('the link to the map keeps the filters', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en?beds=3');
  await page.getByRole('link', { name: 'On the map' }).click();
  await expect(page).toHaveURL(/\/en\?beds=3#map$/);
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(4);
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(6);
});

test('on a wide screen the map stays above the homes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/en');
  const map = page.locator('.leaflet-container');
  await expect(map).toBeInViewport({ ratio: 0.9 });
  await expect(page.getByRole('link', { name: 'On the map' })).toBeHidden();
  const bottom = await map.evaluate((el) => el.getBoundingClientRect().bottom);
  const filters = await page.getByLabel('Bedrooms').boundingBox();
  expect(filters?.y).toBeGreaterThan(bottom);
});
