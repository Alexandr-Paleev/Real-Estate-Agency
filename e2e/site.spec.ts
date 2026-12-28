import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  // The map's pictures come from another site. The tests do not need them.
  await context.route('https://*.tile.openstreetmap.org/**', (route) =>
    route.abort(),
  );
});

async function openAdmin(page: Page) {
  await page.goto('http://localhost:4300');
  await page.getByLabel('Password').fill('browser-tests');
  await page.getByRole('button', { name: 'Log in' }).click();
}

const LANGUAGES = [
  ['EN', 'Phuket Villas', 'Luxury Villa in Bang Tao'],
  ['RU', 'Виллы на Пхукете', 'Роскошная вилла в Банг Тао'],
  ['TH', 'วิลล่าในภูเก็ต', 'วิลล่าหรูในบางเทา'],
];

for (const [lang, heading, villa] of LANGUAGES) {
  test(`the map and the list in ${lang}`, async ({ page }) => {
    await page.goto(`/?lang=${lang}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page.locator('.leaflet-marker-icon')).toHaveCount(6);

    await page.getByRole('link', { name: villa }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(villa);
  });
}

test('a visitor sends an inquiry and the admin marks it', async ({ page }) => {
  const name = `Visitor ${Date.now()}`;
  await page.goto('/property/condo-patong');
  await page.getByRole('button', { name: 'Inquire Now' }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Phone, email or messenger').fill('a@example.com');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('status')).toContainText('Thank you');

  await openAdmin(page);
  await page.getByRole('button', { name: 'Inquiries' }).click();
  const inquiry = page.getByRole('listitem').filter({ hasText: name });
  await expect(inquiry).toContainText('Modern Condo in Patong');
  await inquiry.getByLabel('Handled').click();
  await expect(inquiry.getByLabel('Handled')).toBeEnabled();
  await page.reload();
  await page.getByRole('button', { name: 'Inquiries' }).click();
  await expect(inquiry.getByLabel('Handled')).toBeChecked();
});

test('an edit shows on the site at once', async ({ page }) => {
  const title = `Villa ${Date.now()}`;
  // Read before the edit: both pages are in the site's cache.
  await page.goto('/property/villa-chalong-forest');
  await page.goto('/');

  await openAdmin(page);
  await page
    .getByRole('row')
    .filter({ hasText: '35,000,000' })
    .getByRole('button', { name: 'Edit' })
    .click();
  await page.getByLabel('Title (EN)').fill(title);
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  // The answer of the server, before the page asks the API itself.
  for (const path of ['/', '/property/villa-chalong-forest']) {
    const response = await page.request.get(path);
    expect(await response.text()).toContain(title);
  }
});
