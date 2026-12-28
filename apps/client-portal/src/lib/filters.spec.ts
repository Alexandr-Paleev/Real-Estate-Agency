import { describe, expect, it } from 'vitest';
import { select } from './filters';
import type { Property } from './property';

const property = (slug: string, change: Partial<Property>): Property => ({
  id: slug,
  slug,
  title: slug,
  description: '',
  lat: 7.9,
  lng: 98.3,
  type: 'VILLA',
  status: 'AVAILABLE',
  price: 1,
  ...change,
});
const all = [
  property('sold', { status: 'SOLD', price: 5, bedrooms: 5 }),
  property('dear', { price: 100, bedrooms: 4, tenure: 'LEASEHOLD' }),
  property('flat', {
    price: 9,
    bedrooms: 1,
    type: 'CONDO',
    tenure: 'FREEHOLD',
  }),
  property('unknown', { price: 20 }),
];
const found = (query: string) =>
  select(all, new URLSearchParams(query)).map(({ slug }) => slug);

describe('select', () => {
  it.each([
    ['', ['dear', 'flat', 'unknown', 'sold']],
    ['type=CONDO', ['flat']],
    ['tenure=LEASEHOLD', ['dear']],
    ['beds=1', ['dear', 'flat', 'sold']],
    ['max=20', ['flat', 'unknown', 'sold']],
    ['max=20&beds=2', ['sold']],
    ['beds=5&type=CONDO', []],
    ['sort=new', ['unknown', 'flat', 'dear', 'sold']],
    ['sort=low', ['flat', 'unknown', 'dear', 'sold']],
    ['sort=high', ['dear', 'unknown', 'flat', 'sold']],
  ])('%s', (query, slugs) => {
    expect(found(query)).toEqual(slugs);
  });

  it('leaves the list it was given as it is', () => {
    found('sort=low');
    expect(all[0].slug).toBe('sold');
  });
});
