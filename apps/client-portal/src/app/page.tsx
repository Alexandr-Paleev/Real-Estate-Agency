import { Header } from '@/components/header';
import { PropertiesView } from '@/components/properties-view';
import { alternates } from '@/lib/addresses';
import { inLang } from '@/lib/labels';
import { getProperties } from '@/lib/property';
import { hasWordSearch } from '@/lib/word-search';

const TITLE = {
  EN: 'Phuket Villas',
  RU: 'Виллы на Пхукете',
  TH: 'วิลล่าในภูเก็ต',
};

const DESCRIPTION = {
  EN: 'Villas and condos for sale in Phuket, Thailand, on a map and in a list.',
  RU: 'Виллы и кондо на продажу на Пхукете, Таиланд: на карте и списком.',
  TH: 'วิลล่าและคอนโดขายในภูเก็ต ประเทศไทย บนแผนที่และในรายการ',
};

interface PageProps {
  searchParams: Promise<{ lang?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps) {
  const { lang = 'EN' } = await searchParams;
  return {
    title: `${inLang(TITLE, lang)} - Phuket Estate`,
    description: inLang(DESCRIPTION, lang),
    alternates: alternates(lang),
  };
}

export default async function Index({ searchParams }: PageProps) {
  const { lang = 'EN' } = await searchParams;
  const properties = await getProperties(lang);

  return (
    <div className="min-h-screen bg-background">
      <Header currentLang={lang} />

      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">{inLang(TITLE, lang)}</h1>

        <PropertiesView
          initialData={properties}
          lang={lang}
          hasWordSearch={hasWordSearch()}
        />
      </main>
    </div>
  );
}
