import { expect, test, type Page } from '@playwright/test';

const rows = (page: Page, name: string) =>
  page.getByRole('row').getByRole('button', { name }).first();
const edit = (page: Page) => page.getByRole('dialog');
const title = (page: Page) => edit(page).getByLabel('Title (EN)');

/** Where the focus is: in the window, on the page behind it, or on neither. */
const focus = (page: Page) =>
  page.evaluate(() => {
    const at = document.activeElement;
    if (!at || at === document.body) return 'none';
    return at.closest('dialog, [role=dialog], [role=alertdialog]')
      ? 'window'
      : 'behind';
  });

// One test, as each login counts: the API takes ten in fifteen minutes.
test('the windows of the admin panel keep the keyboard', async ({ page }) => {
  await page.goto('http://localhost:4300');
  await page.getByLabel('Password').fill('browser-tests');
  await page.getByRole('button', { name: 'Log in' }).click();

  for (const [name, role] of [
    ['Edit', 'dialog'],
    ['Delete', 'alertdialog'],
  ] as const) {
    await test.step(`Tab does not leave the window of ${name}`, async () => {
      const button = rows(page, name);
      await button.click();
      await expect(
        page.getByRole(role).getByRole('button', { name: 'Cancel' }),
      ).toBeVisible();
      await expect.poll(() => focus(page)).toBe('window');
      for (const key of ['Tab', 'Shift+Tab']) {
        const places = new Set<string>();
        for (let i = 0; i < 45; i++) {
          await page.keyboard.press(key);
          places.add(await focus(page));
        }
        expect(places).toContain('window');
        expect(places).not.toContain('behind');
      }

      await page.keyboard.press('Escape');
      await expect(page.getByRole(role)).toHaveCount(0);
      await expect(button).toBeFocused();
    });
  }

  await test.step('Escape closes an empty form without a question', async () => {
    await page.getByRole('button', { name: 'Add Property' }).click();
    await expect(title(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(edit(page)).toHaveCount(0);
  });

  await test.step('a file chooser closed without a choice', async () => {
    await rows(page, 'Edit').click();
    await page
      .getByLabel('Upload photos')
      .evaluate((field) =>
        field.dispatchEvent(new Event('cancel', { bubbles: true })),
      );
    await expect(title(page)).toBeVisible();
  });

  const asked: string[] = [];
  let agree = false;
  page.on('dialog', async (question) => {
    asked.push(question.message());
    await (agree ? question.accept() : question.dismiss());
  });

  await test.step('Escape asks before it throws a change away', async () => {
    await title(page).fill('Changed');
    // Twice: of the dialog's own `cancel` a page can stop only the first.
    for (const times of [1, 2]) {
      await page.keyboard.press('Escape');
      await expect.poll(() => asked.length).toBe(times);
      await expect(title(page)).toHaveValue('Changed');
    }
    agree = true;
    await page.keyboard.press('Escape');
    await expect(edit(page)).toHaveCount(0);
  });

  await test.step('an uploaded photo is a change too', async () => {
    await page.route('**/api/photos', (route) =>
      route.fulfill({ json: { url: 'https://photos.example/1.jpg' } }),
    );
    agree = false;
    await rows(page, 'Edit').click();
    await page
      .getByLabel('Upload photos')
      .setInputFiles('apps/client-portal/public/images/villa_rawai.png');
    await expect(page.getByLabel('Photo addresses')).toHaveValue(/example/);
    await page.keyboard.press('Escape');
    await expect.poll(() => asked.length).toBe(4);
    await expect(edit(page)).toBeVisible();
  });

  await test.step('Cancel asks as Escape does', async () => {
    const cancel = edit(page).getByRole('button', { name: 'Cancel' });
    await cancel.click();
    await expect.poll(() => asked.length).toBe(5);
    await expect(edit(page)).toBeVisible();

    agree = true;
    const taken = page.waitForRequest(
      (request) =>
        request.method() === 'DELETE' && request.url().endsWith('/api/photos'),
    );
    await cancel.click();
    await expect(edit(page)).toHaveCount(0);
    // The photo of a form that was not saved is not kept.
    expect((await taken).postDataJSON()).toEqual({
      urls: ['https://photos.example/1.jpg'],
    });
  });
});
