'use client';

import { usePathname } from 'next/navigation';
import { ListLink } from '@/components/list-link';
import { Button } from '@/components/ui/button';

export default function PropertyNotFound() {
  const lang = usePathname().slice(1, 3).toUpperCase();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <h1 className="text-2xl font-bold mb-4">
        {lang === 'RU'
          ? 'Объект не найден'
          : lang === 'TH'
            ? 'ไม่พบอสังหาริมทรัพย์'
            : 'Property Not Found'}
      </h1>
      <ListLink lang={lang}>
        <Button>
          {lang === 'RU'
            ? 'Назад к списку'
            : lang === 'TH'
              ? 'กลับไปที่รายการ'
              : 'Back to Listings'}
        </Button>
      </ListLink>
    </div>
  );
}
