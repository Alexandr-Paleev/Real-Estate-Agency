import { expect, test } from '@playwright/test';

const LANGUAGES = [
  [
    'en',
    'A demonstration project. These homes are not for sale.',
    'Your personal data',
    'Code on GitHub',
  ],
  [
    'ru',
    'Демонстрационный проект. Эти объекты не продаются.',
    'Ваши персональные данные',
    'Код на GitHub',
  ],
  [
    'th',
    'โครงการสาธิต อสังหาริมทรัพย์เหล่านี้ไม่ได้มีไว้ขาย',
    'ข้อมูลส่วนบุคคลของคุณ',
    'โค้ดบน GitHub',
  ],
];

for (const [lang, demo, privacy, code] of LANGUAGES) {
  test(`the pages in ${lang} say that this is a demonstration`, async ({
    page,
  }) => {
    for (const [path, status] of [
      ['', 200],
      ['/property/condo-patong', 200],
      ['/privacy', 200],
      ['/property/no-such-villa', 404],
      ['/no-such-page', 404],
    ] as const) {
      const response = await page.goto(`/${lang}${path}`);
      expect(response?.status()).toBe(status);
      const footer = page.getByRole('contentinfo');
      await expect(footer).toContainText(demo);
      await expect(footer.getByRole('link', { name: code })).toHaveAttribute(
        'href',
        'https://github.com/Alexandr-Paleev/Real-Estate-Agency',
      );
      await expect(footer.getByRole('link', { name: privacy })).toHaveAttribute(
        'href',
        `/${lang}/privacy`,
      );
    }

    await page.goto(`/${lang}/property/condo-patong`);
    const form = page.locator('form');
    await page.locator('main .rounded-2xl button').last().click();
    await expect(form).toContainText(demo);
  });
}

test('the footer follows a change of the language', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('link', { name: 'RU', exact: true }).click();
  await expect(page).toHaveURL(/\/ru$/);
  const footer = page.getByRole('contentinfo');
  await expect(footer).toContainText('Демонстрационный проект');
  await expect(footer.locator('a[href="/ru/privacy"]')).toBeVisible();
});
