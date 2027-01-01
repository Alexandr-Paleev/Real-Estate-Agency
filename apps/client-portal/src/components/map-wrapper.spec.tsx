import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import MapWrapper from './map-wrapper';

it.each([
  ['EN', 'Loading map...'],
  ['RU', 'Карта загружается...'],
  ['TH', 'กำลังโหลดแผนที่...'],
])('says in %s that the map is on its way', (lang, text) => {
  const html = renderToStaticMarkup(<MapWrapper properties={[]} lang={lang} />);
  expect(html).toContain(text);
});
