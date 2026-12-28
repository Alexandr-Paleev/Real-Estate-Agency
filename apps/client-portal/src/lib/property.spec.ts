import { describe, expect, it } from 'vitest';
import { facts, type Property } from './property';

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
