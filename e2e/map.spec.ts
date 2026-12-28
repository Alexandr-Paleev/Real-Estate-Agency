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

  // A click, not a new address: the map stays on the page.
  await page.getByRole('link', { name: 'RU', exact: true }).click();
  await expect(page.getByTitle('Современное кондо в Патонге')).toBeVisible();
});
