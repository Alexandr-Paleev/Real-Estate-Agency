import { expect, test } from '@playwright/test';

test('a visitor saves a property and shares it', async ({ page }) => {
  await page.goto('/en');
  const cards = page.locator('main a[href*="/property/"]');
  await cards
    .filter({ hasText: 'Kamala' })
    .locator('..')
    .getByRole('button', { name: 'Save' })
    .click();
  await page.getByRole('button', { name: 'Saved' }).click();
  await expect(cards).toHaveCount(1);
  await expect(page).toHaveURL(/\?saved=1$/);
  await page.reload();
  await expect(cards).toHaveCount(1);

  await cards.click();
  const isSaved = page
    .getByRole('button', { name: 'Save', pressed: true })
    .first();
  await expect(isSaved).toBeVisible();

  // Others of its type: not itself and not the one that is sold.
  await expect(page.getByRole('heading', { name: 'Similar' })).toBeVisible();
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: /Kamala|Sold|Condo/ })).toHaveCount(0);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => (document.title = text) },
    });
  });
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
  await expect(page).toHaveTitle(/\/en\/property\/[\w-]*kamala[\w-]*$/);

  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw new DOMException('Write permission denied', 'NotAllowedError');
    };
  });
  await page.getByRole('button', { name: 'Link copied' }).click();
  await expect(
    page.getByRole('button', { name: 'Copy it from the address bar' }),
  ).toBeVisible();

  await isSaved.click();
  await page.goto('/en?saved=1');
  await expect(cards).toHaveCount(0);
});
