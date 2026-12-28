import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { Gallery } from '@/components/gallery';
import { Photo } from '@/components/photo';
import { InquiryForm } from '@/components/inquiry-form';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { inLang, statusLabel, typeLabel } from '@/lib/labels';
import { chats } from '@/lib/contacts';
import { alternates, pagePath, SITE_URL } from '@/lib/addresses';
import { facts, formatPrice, type Property } from '@/lib/property';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

async function getProperty(
  slug: string,
  lang: string,
): Promise<Property | null> {
  const res = await fetch(`${API_URL}/api/properties/${slug}?lang=${lang}`, {
    cache: 'force-cache',
    next: { tags: [`property-${slug}`] },
  });

  if (res.status === 404) return null;
  // A failing API does not mean the property is gone: no 404 for that.
  if (!res.ok) throw new Error(`Failed to fetch property: ${res.status}`);

  // An empty body means there is no such property either.
  const body = await res.text();
  return body ? JSON.parse(body) : null;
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
  return {
    title,
    description,
    alternates: alternates(lang, `/property/${slug}`),
    openGraph: { title, description, images: images?.slice(0, 1) },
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

  const planTitle = inLang(
    { EN: 'Floor plan', RU: 'Планировка', TH: 'แปลนบ้าน' },
    lang,
  );

  return (
    <div className="min-h-screen bg-background">
      <Header currentLang={lang} />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href={pagePath(lang)}>
            <Button variant="outline" size="sm">
              ←{' '}
              {lang === 'RU'
                ? 'Назад к списку'
                : lang === 'TH'
                  ? 'กลับไปที่รายการ'
                  : 'Back to Listings'}
            </Button>
          </Link>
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

            <div className="mb-8">
              <p className="text-3xl font-bold text-primary">
                {formatPrice(property.price, lang)}
              </p>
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
      </main>
    </div>
  );
}
