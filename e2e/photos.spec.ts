import { expect, test } from '@playwright/test';

test('the photos of the first page are light', async ({ page, request }) => {
  const sizes: Promise<number>[] = [];
  page.on('response', (response) => {
    if (response.url().includes('villa') || response.url().includes('condo')) {
      if (response.request().resourceType() === 'image') {
        sizes.push(response.body().then((body) => body.length));
      }
    }
  });
  await page.goto('/en');
  for (const photo of await page.locator('main a img').all()) {
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveJSProperty('complete', true);
  }
  await page.waitForLoadState('networkidle');
  const all = await Promise.all(sizes);
  expect(all.length).toBeGreaterThan(3);
  expect(all.reduce((sum, size) => sum + size, 0)).toBeLessThan(1_000_000);

  // The server makes smaller only the site's own photos.
  for (const url of [
    'https://example.com/a.png',
    '/favicon.ico',
    '/images/villa_rawai.png?1',
  ]) {
    const response = await request.get('/_next/image', {
      params: { url, w: 640, q: 75 },
    });
    expect(response.status()).toBe(400);
  }
});

test('the photos of a property in full size', async ({ page }) => {
  await page.goto('http://localhost:4300');
  await page.getByLabel('Password').fill('browser-tests');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page
    .getByRole('row')
    .filter({ hasText: '65,000,000' })
    .getByRole('button', { name: 'Edit' })
    .click();
  await page
    .getByLabel('Photo addresses')
    .fill('/images/villa_rawai.png\n/images/villa_kamala.png');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.goto('/en/property/villa-rawai');
  await page.getByRole('button', { name: 'Enlarge photo 2' }).click();
  const gallery = page.getByRole('dialog');
  const first = gallery.getByRole('img', { name: 'Rawai 1' });
  const second = gallery.getByRole('img', { name: 'Rawai 2' });
  await expect(second).toBeInViewport();
  await expect(first).not.toBeInViewport();

  await page.keyboard.press('ArrowLeft');
  await expect(second).not.toBeInViewport();
  await expect(first).toBeInViewport();
  await gallery.getByRole('button', { name: 'Next' }).click();
  await expect(first).not.toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(gallery).toBeHidden();
});
