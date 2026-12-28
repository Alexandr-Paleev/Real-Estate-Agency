import { isSold, TYPES, type Texts } from './labels';
import { TENURES, type Property } from './property';

const ANY: Texts = { EN: 'Any', RU: 'Не важно', TH: 'ทั้งหมด' };
const million = (n: number): [string, Texts] => [
  String(n * 1_000_000),
  { EN: `${n} million`, RU: `${n} млн`, TH: `${n} ล้าน` },
];
const orMore = (n: number): [string, Texts] => [
  String(n),
  { EN: `${n}+`, RU: `${n}+`, TH: `${n}+` },
];

/** The choices, by the name each has in the page's address. */
export const FILTERS: Record<
  string,
  { label: Texts; options: [string, Texts][] }
> = {
  type: {
    label: { EN: 'Type', RU: 'Тип', TH: 'ประเภท' },
    options: [['', ANY], ...Object.entries(TYPES)],
  },
  beds: {
    label: { EN: 'Bedrooms', RU: 'Спальни', TH: 'ห้องนอน' },
    options: [['', ANY], ...[1, 2, 3, 4, 5].map(orMore)],
  },
  max: {
    label: { EN: 'Price up to, THB', RU: 'Цена до, THB', TH: 'ราคาไม่เกิน' },
    options: [['', ANY], ...[10, 20, 50, 100].map(million)],
  },
  tenure: {
    label: { EN: 'Ownership', RU: 'Собственность', TH: 'กรรมสิทธิ์' },
    options: [['', ANY], ...Object.entries(TENURES)],
  },
  sort: {
    label: { EN: 'Order', RU: 'Порядок', TH: 'เรียงตาม' },
    options: [
      ['', { EN: 'Usual', RU: 'Обычный', TH: 'ปกติ' }],
      ['new', { EN: 'Newest', RU: 'Сначала новые', TH: 'ใหม่ล่าสุด' }],
      ['low', { EN: 'Cheapest', RU: 'Сначала дешёвые', TH: 'ราคาต่ำสุด' }],
      ['high', { EN: 'Most expensive', RU: 'Сначала дорогие', TH: 'ราคาสูงสุด' }],
    ],
  },
};

/**
 * The properties that fit, what is sold last. One without the fact asked about
 * does not fit. The list comes from the API with the oldest first.
 */
export function select(properties: Property[], params: URLSearchParams) {
  const get = (name: string) => params.get(name) ?? '';
  const shown = properties.filter(
    (p) =>
      (!get('type') || p.type === get('type')) &&
      (!get('tenure') || p.tenure === get('tenure')) &&
      (!get('beds') || (p.bedrooms ?? -1) >= Number(get('beds'))) &&
      (!get('max') || p.price <= Number(get('max'))),
  );
  if (get('sort') === 'new') shown.reverse();
  if (get('sort') === 'low') shown.sort((a, b) => a.price - b.price);
  if (get('sort') === 'high') shown.sort((a, b) => b.price - a.price);
  return shown.sort((a, b) => Number(isSold(a)) - Number(isSold(b)));
}
