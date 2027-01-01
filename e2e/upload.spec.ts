import { expect, test } from '@playwright/test';

test('the admin uploads photos and a floor plan', async ({ page }) => {
  // The storage is Vercel's: here only what the browser sends to the API.
  const sent: Buffer[] = [];
  const notNeeded: string[] = [];
  await page.route('**/api/photos', async (route) => {
    if (route.request().method() === 'DELETE') {
      notNeeded.push(...route.request().postDataJSON().urls);
      return route.fulfill({ json: { ok: true } });
    }
    sent.push(route.request().postDataBuffer() ?? Buffer.alloc(0));
    const url = `https://photos.example/${sent.length}.jpg`;
    await route.fulfill({ json: { url } });
  });

  await page.goto('http://localhost:4300');
  await page.getByLabel('Password').fill('browser-tests');
  await page.getByRole('button', { name: 'Log in' }).click();
  const edit = page
    .getByRole('row')
    .filter({ hasText: '65,000,000' })
    .getByRole('button', { name: 'Edit' });
  await edit.click();
  const photos = page.getByLabel('Photo addresses');
  const before = await photos.inputValue();

  const file = 'apps/client-portal/public/images/villa_rawai.png';
  await page.getByLabel('Upload photos').setInputFiles([file, file]);
  await expect(photos).toHaveValue(
    `${before}\nhttps://photos.example/1.jpg\nhttps://photos.example/2.jpg`,
  );
  // A JPEG, and small: the file has 800 kB.
  expect(sent[0].readUInt16BE()).toBe(0xffd8);
  expect(sent[0].length).toBeLessThan(400_000);

  await page.getByRole('button', { name: '2.jpg' }).click();
  await expect(photos).toHaveValue(/^https:\/\/photos\.example\/2\.jpg\n/);
  await photos.fill(before);

  await page.getByLabel('upload the floor plan').setInputFiles(file);
  await expect(page.getByLabel('Floor plan address')).toHaveValue(
    'https://photos.example/3.jpg',
  );
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  // All it uploaded: the API knows which of them the property has now.
  await expect
    .poll(() => notNeeded.sort())
    .toEqual([1, 2, 3].map((n) => `https://photos.example/${n}.jpg`));
  await page.goto('/en/property/villa-rawai');
  const plan = page.getByRole('link', { name: 'Floor plan' });
  await expect(plan).toHaveAttribute('href', 'https://photos.example/3.jpg');

  // And without it again.
  await page.goto('http://localhost:4300');
  await edit.click();
  await page.getByLabel('Floor plan address').fill('');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goto('/en/property/villa-rawai');
  await expect(plan).toHaveCount(0);
});
