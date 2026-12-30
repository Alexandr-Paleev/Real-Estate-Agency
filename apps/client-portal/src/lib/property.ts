import { inLang, type Texts } from './labels';

/** A property as the API gives it, with its texts in one language. */
export interface Property {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: number;
  lat: number;
  lng: number;
  images?: string[];
  type: string;
  status: string;
  // Empty where the admin has not filled them in.
  bedrooms?: number | null;
  bathrooms?: number | null;
  area?: number | null;
  landArea?: number | null;
  tenure?: string | null;
  plan?: string | null;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

/**
 * How the site keeps the API's answers. An edit makes the API clear its tag. If
 * that fails, a visit after an hour still gets the old answer, the next the new.
 */
export const kept = (tag: string) => ({
  next: { tags: [tag], revalidate: 3600 },
});

/** Throws when the API fails: an empty list would say that nothing is for sale. */
export async function getProperties(lang: string): Promise<Property[]> {
  const res = await fetch(
    `${API_URL}/api/properties?lang=${lang}`,
    kept('properties'),
  );
  if (!res.ok) throw new Error(`Failed to fetch properties: ${res.status}`);
  return res.json();
}

export const formatPrice = (price: number, lang: string) =>
  new Intl.NumberFormat(lang === 'TH' ? 'th-TH' : 'en-US', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 0,
  }).format(price);

export const TENURES: Record<string, Texts> = {
  FREEHOLD: {
    EN: 'Freehold',
    RU: 'Полная собственность',
    TH: 'กรรมสิทธิ์สมบูรณ์',
  },
  LEASEHOLD: {
    EN: 'Leasehold',
    RU: 'Долгосрочная аренда',
    TH: 'สิทธิการเช่าระยะยาว',
  },
};

const squareMetres = (area: number | null | undefined, lang: string) =>
  area &&
  `${area.toLocaleString('en-US')} ${inLang({ EN: 'm²', RU: 'м²', TH: 'ตร.ม.' }, lang)}`;

/** Up to three others for sale of the same type, the nearest in price first. */
export const similar = (property: Property, all: Property[]) =>
  all
    .filter(
      ({ id, type, status }) =>
        id !== property.id && type === property.type && status !== 'SOLD',
    )
    .sort(
      (a, b) =>
        Math.abs(a.price - property.price) - Math.abs(b.price - property.price),
    )
    .slice(0, 3);

/** What is known of a property, as names and values to show. */
export function facts(property: Property, lang: string) {
  const { bedrooms, bathrooms, area, landArea, tenure } = property;
  const all: [Texts, string | number | null | undefined][] = [
    [{ EN: 'Bedrooms', RU: 'Спальни', TH: 'ห้องนอน' }, bedrooms],
    [{ EN: 'Bathrooms', RU: 'Ванные', TH: 'ห้องน้ำ' }, bathrooms],
    [
      { EN: 'Living area', RU: 'Площадь', TH: 'พื้นที่ใช้สอย' },
      squareMetres(area, lang),
    ],
    [{ EN: 'Land', RU: 'Участок', TH: 'ที่ดิน' }, squareMetres(landArea, lang)],
    [
      { EN: 'Ownership', RU: 'Собственность', TH: 'กรรมสิทธิ์' },
      tenure && (inLang(TENURES[tenure], lang) ?? tenure),
    ],
  ];
  return all.flatMap(([name, value]) =>
    value == null || value === '' ? [] : [{ name: inLang(name, lang), value }],
  );
}
