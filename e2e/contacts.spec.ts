import { expect, test } from '@playwright/test';

test('a visitor asks for a viewing', async ({ page }) => {
  await page.goto('/en/property/condo-patong');
  // The tests set WhatsApp only.
  const chat = page.getByRole('link', { name: 'WhatsApp' });
  await expect(chat).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/66000000000\?text=Modern%20Condo%20in%20Patong.*condo-patong$/,
  );
  await expect(page.getByRole('link', { name: 'LINE' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Inquire Now' }).click();
  await page.getByLabel('Your name').fill('Viewer');
  await page.getByLabel('Phone, email').fill('v@example.com');
  await page.getByLabel('Day of a viewing').fill('2099-01-05');
  await page.getByLabel('Message').fill('After noon.');
  const request = page.waitForRequest('**/api/inquiries');
  await page.getByRole('button', { name: 'Send' }).click();
  expect((await request).postDataJSON()).toMatchObject({
    name: 'Viewer',
    message: 'Viewing on 2099-01-05. After noon.',
  });
  await expect(page.getByRole('status')).toContainText('Thank you');
});
