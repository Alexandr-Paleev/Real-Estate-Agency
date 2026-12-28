/** The address of a page of the site in a language: '' is the first page. */
export const pagePath = (lang: string, page = '') =>
  `/${lang === 'RU' || lang === 'TH' ? lang.toLowerCase() : 'en'}${page}`;

/** Vercel sets the variable: the address of the production site. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:4200';

/** The same page in the other languages, for search engines. */
export const languages = (page = '') => ({
  en: SITE_URL + pagePath('EN', page),
  ru: SITE_URL + pagePath('RU', page),
  th: SITE_URL + pagePath('TH', page),
  'x-default': SITE_URL + pagePath('EN', page),
});

export const alternates = (lang: string, page = '') => ({
  canonical: SITE_URL + pagePath(lang, page),
  languages: languages(page),
});
