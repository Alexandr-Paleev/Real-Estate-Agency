import { expect, test } from '@playwright/test';

const SITE = 'http://localhost:4200';

test('a property has an address and a preview in each language', async ({
  page,
}) => {
  // An old link.
  await page.goto('/property/condo-patong?lang=RU');
  await expect(page).toHaveURL(`${SITE}/ru/property/condo-patong`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page).toHaveTitle(/Современное кондо в Патонге.*8,000,000/);
  const preview = await page
    .locator('meta[property="og:image"]')
    .getAttribute('content');
  expect(preview).toContain(`${SITE}/_next/image?url=%2Fimages%2Fcondo_patong`);
  // A messenger skips a heavy one: the file itself has 700 kB.
  const photo = await page.request.get(preview ?? '');
  expect(photo.headers()['content-type']).toMatch(/^image\//);
  expect((await photo.body()).length).toBeLessThan(300_000);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `${SITE}/ru/property/condo-patong`,
  );
  await expect(page.locator('link[hreflang="th"]')).toHaveAttribute(
    'href',
    `${SITE}/th/property/condo-patong`,
  );

  await page.getByRole('link', { name: 'TH', exact: true }).click();
  await expect(page).toHaveURL(`${SITE}/th/property/condo-patong`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'th');
});

test('a wrong address is a 404 in its language', async ({ page }) => {
  const response = await page.goto('/ru/property/no-such-villa');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading')).toHaveText('Объект не найден');
});

test('search engines get the list of pages', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  // The first page and six properties, in three languages.
  expect(sitemap.match(/<loc>/g)).toHaveLength(21);
  expect(sitemap).toContain(`<loc>${SITE}/ru/property/villa-rawai</loc>`);
});
