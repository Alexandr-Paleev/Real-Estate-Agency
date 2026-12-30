import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Filters } from './filters';

it.each([
  ['type=HOUSE', '>HOUSE<'],
  ['beds=7', '>7<'],
  ['max=35000000', '>35,000,000<'],
])('shows %s from an address', (query, shown) => {
  const html = renderToStaticMarkup(
    <Filters params={new URLSearchParams(query)} lang="EN" />,
  );
  expect(html).toContain(shown);
});
