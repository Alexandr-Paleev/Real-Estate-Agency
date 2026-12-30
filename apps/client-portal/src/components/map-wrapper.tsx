'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { Property } from '@/lib/property';

// As high as the map: the page does not jump when the map comes.
const Loading = () => (
  <div className="h-[400px] w-full bg-slate-100 animate-pulse rounded-xl mb-8 flex items-center justify-center text-muted-foreground">
    Loading map...
  </div>
);

const MapComponent = dynamic(() => import('./map-component'), {
  ssr: false,
  loading: Loading,
});

interface MapWrapperProps {
  properties: Property[];
  lang: string;
}

/** Loads the map only when the visitor comes near it. */
export default function MapWrapper({ properties, lang }: MapWrapperProps) {
  const place = useRef<HTMLDivElement>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    if (!place.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsNear(true);
        observer.disconnect();
      },
      { rootMargin: '300px' },
    );
    observer.observe(place.current);
    return () => observer.disconnect();
  }, []);

  return (
    // The margin is for the page's header, which stays on the screen.
    <div ref={place} id="map" className="order-last mt-8 scroll-mt-20 md:mt-0">
      {isNear ? (
        <MapComponent properties={properties} lang={lang} />
      ) : (
        <Loading />
      )}
    </div>
  );
}
