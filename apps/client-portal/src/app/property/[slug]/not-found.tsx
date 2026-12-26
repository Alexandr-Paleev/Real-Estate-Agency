'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';

export default function PropertyNotFound() {
  const lang = useSearchParams().get('lang') || 'EN';

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <h1 className="text-2xl font-bold mb-4">
        {lang === 'RU'
          ? 'Объект не найден'
          : lang === 'TH'
            ? 'ไม่พบอสังหาริมทรัพย์'
            : 'Property Not Found'}
      </h1>
      <Link href={`/?lang=${lang}`}>
        <Button>
          {lang === 'RU'
            ? 'Назад к списку'
            : lang === 'TH'
              ? 'กลับไปที่รายการ'
              : 'Back to Listings'}
        </Button>
      </Link>
    </div>
  );
}
