'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Filters } from '@/components/filters';
import { PropertyCard } from '@/components/property-card';
import { WordSearch } from '@/components/word-search';
import MapWrapper from '@/components/map-wrapper';
import { select } from '@/lib/filters';
import { rememberFilters } from '@/lib/list-filters';
import { usePageParams } from '@/lib/page-params';
import { useSaved } from '@/lib/saved';
import type { Property } from '@/lib/property';

interface PropertiesViewProps {
  initialData: Property[];
  lang: string;
  hasWordSearch?: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

async function fetchProperties(lang: string): Promise<Property[]> {
  const res = await fetch(`${API_URL}/api/properties?lang=${lang}`);
  if (!res.ok) {
    throw new Error('Failed to fetch properties');
  }
  return res.json();
}

export function PropertiesView({
  initialData,
  lang,
  hasWordSearch,
}: PropertiesViewProps) {
  const params = usePageParams();
  const query = params.toString();
  useEffect(() => rememberFilters(query), [query]);

  const { data: properties = [], isRefetching } = useQuery({
    queryKey: ['properties', lang],
    queryFn: () => fetchProperties(lang),
    initialData,
    refetchOnWindowFocus: true,
  });

  const { ids } = useSaved();
  const filteredProperties = select(properties, params).filter(
    ({ id }) => !params.has('saved') || ids.includes(id),
  );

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

      {/* On a phone the homes come first, the map after them. */}
      <div className="flex flex-col md:block">
        <MapWrapper properties={filteredProperties} lang={lang} />

        <div className="mb-8 md:mt-8">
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

        <div className="mb-8 rounded-2xl border bg-muted p-3 sm:p-4">
          {hasWordSearch && <WordSearch lang={lang} />}
          <Filters params={params} lang={lang} />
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
            {filteredProperties.map((property, index) => (
              <PropertyCard
                key={property.id}
                property={property}
                lang={lang}
                priority={index === 0}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
