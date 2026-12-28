import type { MetadataRoute } from 'next';
import { languages } from '@/lib/addresses';
import { getProperties } from '@/lib/property';

// Not at build time: the API may not run then, and the list would stay empty.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await getProperties('EN');
  return ['', ...properties.map(({ slug }) => `/property/${slug}`)].flatMap(
    (page) => {
      const { en, ru, th } = languages(page);
      return [en, ru, th].map((url) => ({
        url,
        alternates: { languages: languages(page) },
      }));
    },
  );
}
