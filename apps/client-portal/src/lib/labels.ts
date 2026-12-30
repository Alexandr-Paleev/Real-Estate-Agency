export type Texts = Record<'EN' | 'RU' | 'TH', string>;

export const TYPES: Record<string, Texts> = {
  VILLA: { EN: 'Villa', RU: 'Вилла', TH: 'วิลล่า' },
  CONDO: { EN: 'Condo', RU: 'Кондо', TH: 'คอนโด' },
};

const STATUSES: Record<string, Texts> = {
  AVAILABLE: { EN: 'For sale', RU: 'В продаже', TH: 'ขาย' },
  SOLD: { EN: 'Sold', RU: 'Продано', TH: 'ขายแล้ว' },
};

export const DEMO: Texts = {
  EN: 'A demonstration project. These homes are not for sale.',
  RU: 'Демонстрационный проект. Эти объекты не продаются.',
  TH: 'โครงการสาธิต อสังหาริมทรัพย์เหล่านี้ไม่ได้มีไว้ขาย',
};

export function inLang(texts: Texts, lang: string): string;
export function inLang(
  texts: Texts | undefined,
  lang: string,
): string | undefined;
export function inLang(texts: Texts | undefined, lang: string) {
  return texts?.[lang === 'RU' || lang === 'TH' ? lang : 'EN'];
}

// A value without a text here is shown as it is stored.
export const typeLabel = (type: string, lang: string) =>
  inLang(TYPES[type], lang) ?? type;

export const statusLabel = (status: string, lang: string) =>
  inLang(STATUSES[status], lang) ?? status;

export const isSold = (property: { status: string }) =>
  property.status === 'SOLD';
