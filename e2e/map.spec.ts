import { expect, test } from '@playwright/test';

test('a marker has its name in the language of the page', async ({
  context,
  page,
}) => {
  await context.route('https://tile.openstreetmap.org/**', (route) =>
    route.abort(),
  );
  await page.goto('/?lang=EN');
  await expect(page.getByTitle('Modern Condo in Patong')).toBeVisible();

  await page.getByRole('link', { name: 'RU', exact: true }).click();
  await expect(page.getByTitle('Современное кондо в Патонге')).toBeVisible();
});

test('the markers come from the site itself', async ({ context, page }) => {
  const others: string[] = [];
  await context.route(/^https?:\/\/(?!localhost)/, (route) => {
    others.push(new URL(route.request().url()).hostname);
    return route.abort();
  });
  await page.goto('/en');
  const marker = page.getByAltText('Marker').first();
  await expect(marker).toBeVisible();
  await expect(marker).not.toHaveJSProperty('naturalWidth', 0);
  await page.waitForLoadState('networkidle');
  expect([...new Set(others)]).toEqual(['tile.openstreetmap.org']);
});
