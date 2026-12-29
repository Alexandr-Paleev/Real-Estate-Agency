import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.route('https://tile.openstreetmap.org/**', (route) =>
    route.abort(),
  );
});

test('the way back to the list keeps its filters', async ({ page }) => {
  await page.goto('/en?type=VILLA&max=50000000');
  const cards = page.locator('main a[href*="/property/"]');
  await cards.first().click();
  // By way of a similar one, and of another language.
  await page.getByRole('heading', { name: 'Similar' }).waitFor();
  await cards.first().click();
  await page.getByRole('link', { name: 'RU', exact: true }).click();
  await page.getByRole('link', { name: 'Назад к списку' }).click();
  await expect(page).toHaveURL(/\/ru\?type=VILLA&max=50000000$/);
  await expect(cards).toHaveCount(2);

  // From a property that is gone.
  await page.goto('/ru/property/no-such-villa');
  await page.getByRole('link', { name: 'Назад к списку' }).click();
  await expect(cards).toHaveCount(2);

  // Without filters again.
  await page.getByRole('button', { name: 'Сбросить' }).click();
  await cards.first().click();
  await page.getByRole('link', { name: 'Назад к списку' }).click();
  await expect(page).toHaveURL(/\/ru$/);
  await expect(cards).toHaveCount(6);
});

test('an inquiry form opened again has no old error', async ({ page }) => {
  await page.route('**/api/inquiries', (route) =>
    route.fulfill({ status: 500 }),
  );
  await page.goto('/en/property/condo-patong');
  const open = page.getByRole('button', { name: 'Inquire Now' });
  await open.click();
  await page.getByLabel('Your name').fill('A');
  await page.getByLabel('Phone, email or messenger').fill('a@example.com');
  await page.getByRole('button', { name: 'Send' }).click();
  const error = page.getByText('Could not send the inquiry');
  await expect(error).toBeVisible();

  await page.getByRole('button', { name: 'Cancel' }).click();
  await open.click();
  await expect(page.getByLabel('Your name')).toBeVisible();
  await expect(error).toBeHidden();
});
