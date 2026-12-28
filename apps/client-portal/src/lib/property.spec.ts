import { describe, expect, it } from 'vitest';
import { facts, similar, type Property } from './property';

const property: Property = {
  id: '1',
  slug: 'one',
  title: 'First',
  description: '',
  price: 1,
  lat: 7.9,
  lng: 98.3,
  type: 'VILLA',
  status: 'AVAILABLE',
};
const full = {
  ...property,
  bedrooms: 4,
  bathrooms: 5,
  area: 1420,
  landArea: 900,
  tenure: 'LEASEHOLD',
};
const text = (of: Property, lang: string) =>
  facts(of, lang).map(({ name, value }) => `${name} ${value}`);

describe('facts', () => {
  it('names them in the language of the page', () => {
    expect(text(full, 'EN')).toEqual([
      'Bedrooms 4',
      'Bathrooms 5',
      'Living area 1,420 m²',
      'Land 900 m²',
      'Ownership Leasehold',
    ]);
    expect(text(full, 'RU')).toContain('Собственность Долгосрочная аренда');
    expect(text(full, 'TH')).toContain('ที่ดิน 900 ตร.ม.');
  });

  it('leaves out what is not filled in', () => {
    expect(facts(property, 'EN')).toEqual([]);
    expect(text({ ...property, bedrooms: 0, area: null }, 'EN')).toEqual([
      'Bedrooms 0',
    ]);
  });
});

describe('similar', () => {
  it('offers others for sale of the same type, the nearest in price first', () => {
    const at = (id: string, price: number, change?: Partial<Property>) => ({
      ...property,
      id,
      price,
      ...change,
    });
    const shown = at('shown', 50);
    const all = [
      at('far', 500),
      shown,
      at('cheaper', 40),
      at('sold', 50, { status: 'SOLD' }),
      at('condo', 50, { type: 'CONDO' }),
      at('dearer', 55),
      at('near', 49),
    ];
    expect(similar(shown, all).map(({ id }) => id)).toEqual([
      'near',
      'dearer',
      'cheaper',
    ]);
    expect(similar(shown, [shown])).toEqual([]);
  });
});
