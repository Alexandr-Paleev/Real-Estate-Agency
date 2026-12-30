import { expect, test } from '@playwright/test';

test('the admin is told when the site did not take a change', async ({
  page,
}) => {
  // The API's answers are made up: nothing is written.
  let answer: object = {};
  await page.route(/\/api\/properties/, (route) =>
    route.request().method() === 'GET'
      ? route.continue()
      : route.fulfill({ json: answer }),
  );
  await page.goto('http://localhost:4300');
  await page.getByLabel('Password').fill('browser-tests');
  await page.getByRole('button', { name: 'Log in' }).click();

  const add = async () => {
    await page.getByRole('button', { name: 'Add Property' }).click();
    const window = page.getByRole('dialog');
    await window.getByLabel('Title (EN)').fill('Villa');
    await window.getByLabel('Description (EN)').fill('Text');
    await window.getByLabel('Price').fill('1');
    await window.getByLabel('Latitude').fill('7.9');
    await window.getByLabel('Longitude').fill('98.3');
    await window.getByLabel('Photo address').fill('https://example.com/1.jpg');
    await window.getByRole('button', { name: 'Add', exact: true }).click();
  };
  const edit = async () => {
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await page.getByRole('button', { name: 'Save Changes' }).click();
  };
  const remove = async () => {
    await page.getByRole('button', { name: 'Delete' }).first().click();
    const window = page.getByRole('alertdialog');
    await window.getByRole('button', { name: 'Delete' }).click();
  };

  const line = page.getByText('Saved. The site did not refresh');
  for (const act of [add, edit, remove]) {
    // The last is of an API older than this panel.
    for (const [given, count] of [
      [{ refreshed: true }, 0],
      [{ refreshed: false }, 1],
      [{}, 0],
    ] as const) {
      answer = given;
      await act();
      await expect(
        page.locator('[role=dialog], [role=alertdialog]'),
      ).toHaveCount(0);
      await expect(line).toHaveCount(count);
    }
  }
});
