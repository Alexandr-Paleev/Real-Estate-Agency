import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { Gallery } from '@/components/gallery';
import { ListLink } from '@/components/list-link';
import { Photo } from '@/components/photo';
import { Price } from '@/components/price';
import { InquiryForm } from '@/components/inquiry-form';
import { PropertyCard } from '@/components/property-card';
import { SaveButton } from '@/components/save-button';
import { ShareButton } from '@/components/share-button';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { inLang, statusLabel, typeLabel } from '@/lib/labels';
import { chats } from '@/lib/contacts';
import { alternates, pagePath, SITE_URL } from '@/lib/addresses';
import {
  facts,
  formatPrice,
  getProperties,
  kept,
  similar,
  type Property,
} from '@/lib/property';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

async function askApi(
  slug: string,
  lang: string,
  options: RequestInit,
): Promise<Property | null> {
  const res = await fetch(
    `${API_URL}/api/properties/${slug}?lang=${lang}`,
    options,
  );

  if (res.status === 404) return null;
  // A failing API does not mean the property is gone: no 404 for that.
  if (!res.ok) throw new Error(`Failed to fetch property: ${res.status}`);

  // An empty body means there is no such property either.
  const body = await res.text();
  return body ? JSON.parse(body) : null;
}

async function getProperty(slug: string, lang: string) {
  const property = await askApi(slug, lang, kept(`property-${slug}`));
  // Next.js never puts a 404 in place of a kept answer. A property that the
  // list lacks is deleted or too new for the kept list: the API knows which.
  const all = property && (await getProperties(lang).catch(() => null));
  if (!all || all.some((other) => other.slug === slug)) return property;
  return askApi(slug, lang, { cache: 'no-store' }).catch(() => property);
}

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { lang = 'EN' } = await searchParams;
  const property = await getProperty(slug, lang);
  if (!property) return {};

  const title = `${property.title}, ${formatPrice(property.price, lang)}`;
  const { description, images } = property;
  // Messengers skip a heavy picture: of the site's own a small copy is given.
  const preview = images
    ?.slice(0, 1)
    .map((photo) =>
      photo.startsWith('/')
        ? `/_next/image?url=${encodeURIComponent(photo)}&w=1080&q=75`
        : photo,
    );
  return {
    title,
    description,
    alternates: alternates(lang, `/property/${slug}`),
    openGraph: { title, description, images: preview },
  };
}

export default async function PropertyPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const { lang = 'EN' } = await searchParams;
  const property = await getProperty(slug, lang);

  if (!property) notFound();

  // The page is about this property: without the list it does without others.
  const all = await getProperties(lang).catch(() => []);
  const others = similar(property, all);
  const planTitle = inLang(
    { EN: 'Floor plan', RU: 'Планировка', TH: 'แปลนบ้าน' },
    lang,
  );

  return (
    <div className="min-h-screen bg-background">
      <Header currentLang={lang} />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <ListLink lang={lang}>
            <Button variant="outline" size="sm">
              ←{' '}
              {lang === 'RU'
                ? 'Назад к списку'
                : lang === 'TH'
                  ? 'กลับไปที่รายการ'
                  : 'Back to Listings'}
            </Button>
          </ListLink>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {property.images?.length ? (
            <Gallery
              photos={property.images}
              title={property.title}
              lang={lang}
            />
          ) : (
            <div className="aspect-video rounded-2xl bg-muted" />
          )}

          <div className="flex flex-col justify-start">
            <div className="flex items-center gap-2 mb-4">
              <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-bold uppercase tracking-wider">
                {typeLabel(property.type, lang)}
              </span>
              <span className="bg-muted px-3 py-1 rounded-full text-sm font-medium uppercase tracking-wider">
                {statusLabel(property.status, lang)}
              </span>
            </div>

            <h1 className="text-4xl md:text-5xl font-extrabold mb-6 leading-tight">
              {property.title}
            </h1>

            <div className="mb-8 flex flex-wrap items-center gap-3">
              <div className="mr-auto">
                <Price
                  baht={property.price}
                  lang={lang}
                  className="text-3xl font-bold text-primary"
                />
              </div>
              <SaveButton id={property.id} lang={lang} />
              <ShareButton title={property.title} lang={lang} />
            </div>

            <dl className="mb-8 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {facts(property, lang).map(({ name, value }) => (
                <div key={name}>
                  <dt className="text-sm text-muted-foreground">{name}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="prose prose-lg max-w-none text-muted-foreground mb-12">
              <h3 className="text-foreground font-bold mb-4">
                {lang === 'RU'
                  ? 'Описание'
                  : lang === 'TH'
                    ? 'รายละเอียด'
                    : 'Description'}
              </h3>
              <p className="leading-relaxed whitespace-pre-wrap">
                {property.description}
              </p>
            </div>

            {property.plan && (
              <div className="mb-12">
                <h3 className="font-bold mb-4">{planTitle}</h3>
                <a
                  href={property.plan}
                  target="_blank"
                  className="relative block aspect-video border rounded-lg"
                >
                  <Photo
                    src={property.plan}
                    alt={planTitle}
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-contain"
                  />
                </a>
              </div>
            )}

            <InquiryForm propertyId={property.id} lang={lang} />

            <div className="mt-4 flex flex-wrap gap-3">
              {chats(
                `${property.title}\n${SITE_URL}${pagePath(lang, `/property/${slug}`)}`,
              ).map(({ name, href }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
                >
                  {name}
                </a>
              ))}
            </div>
          </div>
        </div>

        {others.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-bold mb-8">
              {inLang(
                {
                  EN: 'Similar properties',
                  RU: 'Похожие объекты',
                  TH: 'อสังหาริมทรัพย์ที่คล้ายกัน',
                },
                lang,
              )}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {others.map((other) => (
                <PropertyCard key={other.id} property={other} lang={lang} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
