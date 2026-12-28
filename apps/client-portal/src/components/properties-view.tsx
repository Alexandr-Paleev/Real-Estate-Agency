'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import MapWrapper from '@/components/map-wrapper';
import { isSold, statusLabel, typeLabel } from '@/lib/labels';
import { facts, type Property } from '@/lib/property';

interface PropertiesViewProps {
  initialData: Property[];
  lang: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const FILTER_LABELS = {
  ALL: { EN: 'All', RU: 'Все', TH: 'ทั้งหมด' },
  VILLA: { EN: 'Villa', RU: 'Виллы', TH: 'วิลล่า' },
  CONDO: { EN: 'Condo', RU: 'Кондо', TH: 'คอนโด' },
};

async function fetchProperties(lang: string): Promise<Property[]> {
  const res = await fetch(`${API_URL}/api/properties?lang=${lang}`);
  if (!res.ok) {
    throw new Error('Failed to fetch properties');
  }
  return res.json();
}

export function PropertiesView({ initialData, lang }: PropertiesViewProps) {
  const [filterType, setFilterType] = useState<string>('ALL');

  const { data: properties = [], isRefetching } = useQuery({
    queryKey: ['properties', lang],
    queryFn: () => fetchProperties(lang),
    initialData,
    refetchOnWindowFocus: true,
  });

  const filteredProperties = useMemo(() => {
    const shown =
      filterType === 'ALL'
        ? properties
        : properties.filter((p) => p.type === filterType);
    // What is sold comes last.
    return [...shown].sort((a, b) => Number(isSold(a)) - Number(isSold(b)));
  }, [properties, filterType]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat(lang === 'TH' ? 'th-TH' : 'en-US', {
      style: 'currency',
      currency: 'THB',
      minimumFractionDigits: 0,
    }).format(price);
  };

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

      <div className="my-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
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

        <div className="flex gap-2 bg-muted p-1 rounded-lg">
          {(['ALL', 'VILLA', 'CONDO'] as const).map((type) => (
            <Button
              key={type}
              variant={filterType === type ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilterType(type)}
            >
              {
                FILTER_LABELS[type][
                  lang === 'RU' || lang === 'TH' ? lang : 'EN'
                ]
              }
            </Button>
          ))}
        </div>
      </div>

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
              href={`/property/${property.slug}?lang=${lang}`}
            >
              <Card className="overflow-hidden flex flex-col h-full transition-all hover:shadow-xl hover:-translate-y-1 cursor-pointer group">
                <div className="aspect-video w-full overflow-hidden relative">
                  {property.images?.[0] ? (
                    <img
                      src={property.images[0]}
                      alt={property.title}
                      className="w-full h-full object-cover transition-transform group-hover:scale-110"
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
                    {formatPrice(property.price)}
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
