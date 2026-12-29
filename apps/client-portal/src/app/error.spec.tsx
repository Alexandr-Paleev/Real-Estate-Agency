import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import PageError from './error';

let path = '';
vi.mock('next/navigation', () => ({ usePathname: () => path }));

it.each([
  ['/en', 'The page did not load', 'Try again'],
  ['/ru/property/some-villa', 'Страница не загрузилась', 'Попробовать ещё раз'],
  ['/th/privacy', 'โหลดหน้าเว็บไม่สำเร็จ', 'ลองอีกครั้ง'],
])('tells at %s in its language that the page failed', (at, text, button) => {
  path = at;
  const html = renderToStaticMarkup(<PageError />);
  expect(html).toContain(text);
  expect(html).toContain(button);
});
