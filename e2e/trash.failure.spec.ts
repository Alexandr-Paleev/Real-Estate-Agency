import { expect, test } from '@playwright/test';

const VILLA = {
  id: 'p1',
  title: 'Villa',
  restorableUntil: '2030-01-31T12:00:00Z',
};

// The API's answers are made up: the panel asks the real one for nothing.
for (const { status, left, says } of [
  {
    status: 404,
    left: [],
    says: 'This property is no longer in the trash: it was already restored, or its 30 days are over.',
  },
  {
    status: 500,
    left: [VILLA],
    says: 'The trash did not answer. Try again.',
  },
]) {
  test(`a restoration that fails with ${status} says why`, async ({ page }) => {
    await page.addInitScript(() =>
      sessionStorage.setItem('admin-token', `${Date.now() + 60_000}.x`),
    );
    await page.route('**/api/properties?*', (route) =>
      route.fulfill({ json: [] }),
    );
    let asked = false;
    await page.route('**/api/trash', (route) =>
      route.fulfill({ json: asked ? left : [VILLA] }),
    );
    await page.route('**/api/trash/p1/restore', (route) => {
      asked = true;
      return route.fulfill({ status, json: {} });
    });

    await page.goto('http://localhost:4300');
    await page.getByRole('button', { name: 'Trash' }).click();
    const again = page.waitForResponse(
      (answer) => asked && answer.url().endsWith('/api/trash'),
    );
    await page.getByRole('button', { name: 'Restore' }).click();
    await again;
    await expect(page.getByRole('alert')).toHaveText(says);
    await expect(page.getByRole('listitem')).toHaveCount(left.length);
  });
}
