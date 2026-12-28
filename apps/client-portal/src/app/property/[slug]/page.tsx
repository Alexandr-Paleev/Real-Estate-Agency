import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { InquiryForm } from '@/components/inquiry-form';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { statusLabel, typeLabel } from '@/lib/labels';
import { alternates, pagePath } from '@/lib/addresses';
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
          <div className="space-y-4">
            <div className="aspect-video w-full rounded-2xl overflow-hidden shadow-2xl">
              {property.images?.[0] ? (
                <img
                  src={property.images[0]}
                  alt={property.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-muted" />
              )}
            </div>
            {property.images && property.images.length > 1 && (
              <div className="grid grid-cols-3 gap-4">
                {property.images.slice(1).map((img, idx) => (
                  <div
                    key={idx}
                    className="aspect-video rounded-lg overflow-hidden shadow-md"
                  >
                    <img
                      src={img}
                      className="w-full h-full object-cover"
                      alt={`${property.title} ${idx + 2}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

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

            <InquiryForm propertyId={property.id} lang={lang} />
          </div>
        </div>
      </main>
    </div>
  );
}
