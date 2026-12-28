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
}

const TENURES: Record<string, Texts> = {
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
