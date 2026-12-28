'use client';

import dynamic from 'next/dynamic';
import type { Property } from '@/lib/property';

const MapComponent = dynamic(() => import('./map-component'), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] w-full bg-slate-100 animate-pulse rounded-xl mb-8 flex items-center justify-center text-muted-foreground">
      Loading map...
    </div>
  ),
});

interface MapWrapperProps {
  properties: Property[];
  lang: string;
}

export default function MapWrapper({ properties, lang }: MapWrapperProps) {
  return <MapComponent properties={properties} lang={lang} />;
}
