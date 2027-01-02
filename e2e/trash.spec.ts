import { expect, test } from '@playwright/test';

const API = 'http://localhost:3000/api';
const PAGE = '/en/property/condo-patong';
const TITLE = 'Modern Condo in Patong';

// One login: the API takes ten in fifteen minutes.
test('a deleted property leaves the site and comes back whole', async ({
  page,
  request,
}) => {
  const read = async () =>
    (await request.get(`${API}/properties/condo-patong`)).json();
  const before = await read();
  const name = `Buyer ${Date.now()}`;
  const inquire = () =>
    request.post(`${API}/inquiries`, {
      data: {
        propertyId: before.id,
        name,
        contact: 'b@example.com',
        message: '',
      },
    });
  expect((await inquire()).ok()).toBe(true);
  // Read before the deletion: both pages are in the site's cache.
  expect(await (await request.get('/en')).text()).toContain(TITLE);
  expect((await request.get(PAGE)).status()).toBe(200);

  await page.goto('http://localhost:4300');
  await page.getByLabel('Password').fill('browser-tests');
  const answer = page.waitForResponse(`${API}/login`);
  await page.getByRole('button', { name: 'Log in' }).click();
  const headers = {
    Authorization: `Bearer ${(await (await answer).json()).token}`,
  };
  const row = page.getByRole('row').filter({ hasText: TITLE });
  await row.getByRole('button', { name: 'Delete' }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(row).toHaveCount(0);

  await test.step('the site and the API do not have it', async () => {
    expect(await (await request.get('/en')).text()).not.toContain(TITLE);
    expect((await request.get(PAGE)).status()).toBe(404);
    expect((await inquire()).status()).toBe(404);
    const one = `${API}/properties/${before.id}`;
    for (const again of [
      await request.get(`${one}/edit`, { headers }),
      await request.patch(one, { headers, data: { price: 1 } }),
      await request.delete(one, { headers }),
    ]) {
      expect(again.status()).toBe(404);
    }
  });

  await test.step('its inquiry can still be answered', async () => {
    await page.getByRole('button', { name: 'Inquiries' }).click();
    await expect(page.getByText(name)).toBeVisible();
  });

  await test.step('it is restored from the trash', async () => {
    await page.getByRole('button', { name: 'Trash' }).click();
    const deleted = page.getByRole('listitem').filter({ hasText: TITLE });
    const day = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await expect(deleted).toContainText(day.toLocaleDateString('en-US'));
    await deleted.getByRole('button', { name: 'Restore' }).click();
    await expect(page.getByText('The trash is empty.')).toBeVisible();
  });

  expect(await read()).toEqual(before);
  expect(await (await request.get('/en')).text()).toContain(TITLE);
  expect((await request.get(PAGE)).status()).toBe(200);
  // Of the API: the panel may show the list it had before.
  const inquiries = await request.get(`${API}/inquiries`, { headers });
  expect(await inquiries.text()).toContain(name);
});
