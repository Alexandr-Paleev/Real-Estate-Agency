import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PropertiesView } from './properties-view';

const property = {
  description: '',
  price: 1,
  lat: 7.9,
  lng: 98.3,
  images: ['/images/a.png'],
  type: 'VILLA',
};
const sold = {
  ...property,
  id: '1',
  slug: 'one',
  title: 'First',
  status: 'SOLD',
};
const forSale = {
  ...property,
  id: '2',
  slug: 'two',
  title: 'Second',
  status: 'AVAILABLE',
};

const render = (properties: (typeof sold)[], lang = 'EN') =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <PropertiesView initialData={properties} lang={lang} />
    </QueryClientProvider>,
  );

describe('PropertiesView', () => {
  it('puts what is sold last', () => {
    const html = render([sold, forSale]);
    expect(html.indexOf('Second')).toBeGreaterThan(-1);
    expect(html.indexOf('Second')).toBeLessThan(html.indexOf('First'));
  });

  it.each([
    ['EN', 'Sold', 'Villa'],
    ['RU', 'Продано', 'Вилла'],
    ['TH', 'ขายแล้ว', 'วิลล่า'],
  ])('marks it in %s', (lang, mark, type) => {
    expect(render([sold], lang)).toContain(`>${mark}<`);
    expect(render([sold], lang)).toContain(`>${type}<`);
    expect(render([forSale], lang)).not.toContain(`>${mark}<`);
  });

  it('shows no photo of another property when one has none', () => {
    const html = render([{ ...forSale, images: [] }]);
    expect(html).toContain('Second');
    expect(html).not.toContain('<img');
  });
});
