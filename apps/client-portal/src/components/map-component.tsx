'use client';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Link from 'next/link';
import { isSold, statusLabel } from '@/lib/labels';

// Fix Leaflet icons in Next.js
const iconUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const iconRetinaUrl =
  'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
const shadowUrl =
  'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

const customIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

interface Property {
  id: string;
  title: string;
  price: number;
  lat: number;
  lng: number;
  status: string;
  slug: string;
}

interface MapComponentProps {
  properties: Property[];
  lang: string;
}

export default function MapComponent({ properties, lang }: MapComponentProps) {
  // Phuket coordinates
  const position: [number, number] = [7.95, 98.33];

  return (
    <div className="h-[400px] w-full rounded-xl overflow-hidden shadow-lg mb-8 z-0 relative">
      <MapContainer
        center={position}
        zoom={10}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {properties.map((property) => (
          <Marker
            // With the title: Leaflet does not change it on a marker it has.
            key={`${property.id} ${property.title}`}
            position={[property.lat, property.lng]}
            icon={customIcon}
            title={property.title}
            opacity={isSold(property) ? 0.5 : 1}
          >
            <Popup>
              <div className="text-center">
                <h3 className="font-bold text-sm mb-1">
                  <Link href={`/property/${property.slug}?lang=${lang}`}>
                    {property.title}
                  </Link>
                </h3>
                {isSold(property) && (
                  <p className="font-bold text-red-700">
                    {statusLabel(property.status, lang)}
                  </p>
                )}
                <p className="text-primary font-semibold">
                  {new Intl.NumberFormat(lang === 'TH' ? 'th-TH' : 'en-US', {
                    style: 'currency',
                    currency: 'THB',
                    minimumFractionDigits: 0,
                  }).format(property.price)}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
