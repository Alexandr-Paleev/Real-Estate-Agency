import { expect, test } from '@playwright/test';

test('words fill in the filters', async ({ page }) => {
  // The model is Cloudflare's: here only what the page does with its answer.
  await page.route('**/api/search', (route) =>
    route.fulfill(
      route.request().postDataJSON().words === 'villa up to 40 million'
        ? { json: { type: 'VILLA', max: 40_000_000 } }
        : { status: 502 },
    ),
  );
  await page.goto('/en');
  const words = page.getByLabel('Search in your own words');
  await words.fill('villa up to 40 million');
  await page.getByRole('button', { name: 'Find' }).click();
  await expect(page).toHaveURL(/\?type=VILLA&max=40000000$/);
  await expect(page.locator('main a[href*="/property/"]')).toHaveCount(1);
  // Not one of the usual prices, and still shown.
  await expect(page.getByLabel('Price up to').locator(':checked')).toHaveText(
    '40,000,000',
  );

  await words.fill('blah');
  await page.getByRole('button', { name: 'Find' }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText(
    'choose the filters',
  );
  await expect(page).toHaveURL(/\?type=VILLA&max=40000000$/);
});
