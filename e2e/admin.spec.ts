import { expect, test, type Page } from '@playwright/test';

async function openAdmin(page: Page) {
  await page.goto('http://localhost:4300');
  await page.getByLabel('Password').fill('browser-tests');
  await page.getByRole('button', { name: 'Log in' }).click();
}

test('every property can be edited and deleted from a phone', async ({
  page,
}) => {
  await openAdmin(page);
  // A phone, a tablet, a small laptop. High enough for all rows: down the page
  // scrolls anyway.
  for (const width of [390, 768, 1024]) {
    await page.setViewportSize({ width, height: 2000 });
    for (const name of ['Edit', 'Delete']) {
      const buttons = page.getByRole('row').getByRole('button', { name });
      await expect(buttons).toHaveCount(6);
      for (const button of await buttons.all()) {
        // Not a click: it would first scroll to what a finger cannot reach.
        await expect(button).toBeInViewport({ ratio: 0.99 });
      }
    }
  }
});

test('an edit is not saved while its photos are on their way', async ({
  page,
}) => {
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  await page.route('**/api/photos', async (route) => {
    await arrived;
    await route.fulfill({ json: { url: 'https://photos.example/1.jpg' } });
  });
  const file = 'apps/client-portal/public/images/villa_rawai.png';
  const edit = page.getByRole('button', { name: 'Edit' });
  const upload = page.getByLabel('Upload photos');
  const save = page.getByRole('button', { name: 'Save Changes' });
  // The same button. The field for files is a "button" too: hence exact.
  const wait = page.getByRole('button', { name: 'Uploading...', exact: true });

  await openAdmin(page);
  await edit.first().click();
  await expect(save).toBeEnabled();
  await upload.setInputFiles(file);
  await expect(wait).toBeDisabled();
  arrive();
  await expect(page.getByLabel('Photo addresses')).toHaveValue(
    /https:\/\/photos\.example\/1\.jpg$/,
  );
  await expect(save).toBeEnabled();

  // The upload of a window that was closed does not hold the next window.
  await page.route('**/api/photos', () => undefined); // no answer
  await upload.setInputFiles(file);
  await expect(wait).toBeDisabled();
  page.once('dialog', (question) => question.accept());
  await page.getByRole('button', { name: 'Cancel' }).click();
  await edit.last().click();
  await expect(save).toBeEnabled();
});
