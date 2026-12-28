import { expect, it } from 'vitest';
import { hasWordSearch, understand } from './word-search';

const EXAMPLES: [string, object][] = [
  [
    'villa with 3 bedrooms up to 50 million baht',
    { type: 'VILLA', beds: 3, max: 50_000_000 },
  ],
  ['a flat I can fully own', { type: 'CONDO', tenure: 'FREEHOLD' }],
  ['cheapest condo first', { type: 'CONDO', sort: 'low' }],
  ['4+ bedrooms under 90M', { beds: 4, max: 90_000_000 }],
  ['a house on a long lease', { type: 'VILLA', tenure: 'LEASEHOLD' }],
  ['something nice near the sea', {}],
  ['villa up to 500 000 dollars', { type: 'VILLA' }],
  [
    'вилла, три спальни, до 50 млн бат',
    { type: 'VILLA', beds: 3, max: 50_000_000 },
  ],
  ['квартира до 10 миллионов', { type: 'CONDO', max: 10_000_000 }],
  ['покажи сначала новые виллы', { type: 'VILLA', sort: 'new' }],
  ['дом в полную собственность', { type: 'VILLA', tenure: 'FREEHOLD' }],
  ['самые дорогие', { sort: 'high' }],
  [
    'วิลล่า 3 ห้องนอน ไม่เกิน 50 ล้านบาท',
    { type: 'VILLA', beds: 3, max: 50_000_000 },
  ],
  ['คอนโดราคาถูกที่สุด', { type: 'CONDO', sort: 'low' }],
  ['บ้าน 4 ห้องนอน', { type: 'VILLA', beds: 4 }],
];

// Asks the real model, so only with Cloudflare's variables: not in CI.
it.skipIf(!hasWordSearch())(
  'the model understands at least 13 of 15 examples',
  { timeout: 120_000 },
  async () => {
    const wrong = [];
    for (const [words, expected] of EXAMPLES) {
      const found = await understand(words).catch(String);
      try {
        expect(found).toEqual(expected);
      } catch {
        wrong.push({ words, expected, found });
      }
    }
    console.log(`${EXAMPLES.length - wrong.length} of ${EXAMPLES.length}`);
    if (wrong.length) console.log(wrong);
    expect(wrong.length).toBeLessThanOrEqual(2);
  },
);
