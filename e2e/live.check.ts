import { expect, test } from '@playwright/test';

// On the live site: open pages here, send and save nothing.
//
// The other browser tests run on `next start`. Vercel runs the same build in
// another way: once CI was green and every page of the live site had a fault.
const API = 'https://rea-api.vercel.app';
const ADMIN_PANEL = 'https://rea-admin-sand.vercel.app';
const LANGUAGES = ['en', 'th', 'ru']; // in the order of the header's links

test('the API and the admin panel answer', async ({ page, request }) => {
  const response = await request.get(`${API}/api/properties`);
  expect(response.status()).toBe(200);
  await page.goto(ADMIN_PANEL);
  await expect(page.getByLabel('Password')).toBeVisible();
});

test('every page of the site works', async ({ context, request }) => {
  // The map's tiles are of another site: their faults are not ours.
  await context.route('https://tile.openstreetmap.org/**', (route) =>
    route.abort(),
  );

  // The counter of visits is the only script outside /_next/, at an address that
  // each build makes anew. This check is not a visitor.
  await context.route('**/*', (route) => {
    const request = route.request();
    const isCounter =
      request.resourceType() === 'script' &&
      !new URL(request.url()).pathname.startsWith('/_next/');
    return isCounter ? route.abort() : route.fallback();
  });

  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(
    ([, address]) => new URL(address).pathname,
  );
  expect(listed.join()).toContain('/property/');

  // Each property in each language. The sitemap is made from the same list, so
  // a property that the API itself loses is not noticed here.
  const properties: { slug: string }[] = await (
    await request.get(`${API}/api/properties`)
  ).json();
  const known = ['', ...properties.map(({ slug }) => `/property/${slug}`)];
  expect(listed.sort()).toEqual(
    known.flatMap((page) => LANGUAGES.map((lang) => `/${lang}${page}`)).sort(),
  );

  const paths = [
    ...listed,
    ...LANGUAGES.map((lang) => `/${lang}/privacy`),
    ...LANGUAGES.map((lang) => `/${lang}?beds=3&sort=low`),
  ];

  const faults: string[] = [];
  for (const path of paths) {
    const page = await context.newPage();
    // React says here that the server's page is not the browser's.
    page.on('pageerror', ({ message }) => faults.push(`${path}: ${message}`));
    page.on('response', (response) => {
      if (response.status() < 400) return;
      faults.push(`${path}: ${response.status()} ${response.url()}`);
    });
    await page.goto(path, { waitUntil: 'networkidle' });

    // The same page with the same filters, in each language.
    const links = await page
      .locator('nav a')
      .evaluateAll((all) => all.map((link) => link.getAttribute('href')));
    const expected = LANGUAGES.map((lang) => `/${lang}${path.slice(3)}`);
    if (links.join() !== expected.join()) {
      faults.push(`${path}: the language links are ${links.join(' ')}`);
    }
    await page.close();
  }
  expect(faults).toEqual([]);
  console.log(`${paths.length} pages`);
});
