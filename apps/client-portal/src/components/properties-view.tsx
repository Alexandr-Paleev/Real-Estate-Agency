'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Filters } from '@/components/filters';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Photo } from '@/components/photo';
import MapWrapper from '@/components/map-wrapper';
import { isSold, statusLabel, typeLabel } from '@/lib/labels';
import { pagePath } from '@/lib/addresses';
import { select } from '@/lib/filters';
import { facts, formatPrice, type Property } from '@/lib/property';

interface PropertiesViewProps {
  initialData: Property[];
  lang: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

async function fetchProperties(lang: string): Promise<Property[]> {
  const res = await fetch(`${API_URL}/api/properties?lang=${lang}`);
  if (!res.ok) {
    throw new Error('Failed to fetch properties');
  }
  return res.json();
}

export function PropertiesView({ initialData, lang }: PropertiesViewProps) {
  const params = new URLSearchParams(useSearchParams() ?? '');

  const { data: properties = [], isRefetching } = useQuery({
    queryKey: ['properties', lang],
    queryFn: () => fetchProperties(lang),
    initialData,
    refetchOnWindowFocus: true,
  });

  const filteredProperties = select(properties, params);

  return (
    <>
      {isRefetching && (
        <div className="fixed bottom-4 right-4 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm animate-pulse z-50">
          {lang === 'RU'
            ? 'Обновление...'
            : lang === 'TH'
              ? 'กำลังอัปเดต...'
              : 'Updating...'}
        </div>
      )}

      <MapWrapper properties={filteredProperties} lang={lang} />

      <div className="my-8">
        <h2 className="text-2xl font-bold">
          {lang === 'RU'
            ? 'Объекты'
            : lang === 'TH'
              ? 'อสังหาริมทรัพย์'
              : 'Properties'}
        </h2>
        <p className="text-muted-foreground text-sm">
          {lang === 'RU'
            ? `Найдено объектов: ${filteredProperties.length}`
            : lang === 'TH'
              ? `พบ ${filteredProperties.length} รายการ`
              : `${filteredProperties.length} properties found`}
        </p>
      </div>

      <Filters params={params} lang={lang} />

      {filteredProperties.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed rounded-xl text-muted-foreground">
          {lang === 'RU'
            ? 'Нет объектов по вашему запросу'
            : lang === 'TH'
              ? 'ไม่พบอสังหาริมทรัพย์ตามตัวกรองนี้'
              : 'No properties found for this filter'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProperties.map((property) => (
            <Link
              key={property.id}
              href={pagePath(lang, `/property/${property.slug}`)}
            >
              <Card className="overflow-hidden flex flex-col h-full transition-all hover:shadow-xl hover:-translate-y-1 cursor-pointer group">
                <div className="aspect-video w-full overflow-hidden relative">
                  {property.images?.[0] ? (
                    <Photo
                      src={property.images[0]}
                      alt={property.title}
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover transition-transform group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted" />
                  )}
                  {isSold(property) && (
                    <div className="absolute top-2 left-2 bg-red-700 text-white px-2 py-1 rounded text-xs font-bold uppercase">
                      {statusLabel(property.status, lang)}
                    </div>
                  )}
                  <div className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold uppercase">
                    {typeLabel(property.type, lang)}
                  </div>
                </div>
                <CardHeader>
                  <CardTitle className="line-clamp-1 group-hover:text-primary transition-colors">
                    {property.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <CardDescription className="line-clamp-3">
                    {property.description}
                  </CardDescription>
                  <p className="mt-3 text-sm">
                    {facts(property, lang)
                      .slice(0, 3)
                      .map(({ name, value }) => `${name} ${value}`)
                      .join(' · ')}
                  </p>
                </CardContent>
                <CardFooter className="border-t pt-4 flex justify-between items-center bg-muted/30">
                  <p className="font-bold text-xl text-primary">
                    {formatPrice(property.price, lang)}
                  </p>
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                    {lang === 'RU'
                      ? 'Подробнее'
                      : lang === 'TH'
                        ? 'รายละเอียด'
                        : 'Details'}{' '}
                    →
                  </span>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
