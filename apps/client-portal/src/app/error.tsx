'use client';

import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { inLang } from '@/lib/labels';

/** In place of a page the server could not make, as when the API fails. */
export default function PageError() {
  const lang = usePathname().slice(1, 3).toUpperCase();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
      <h1 className="text-2xl font-bold mb-4">
        {inLang(
          {
            EN: 'The page did not load',
            RU: 'Страница не загрузилась',
            TH: 'โหลดหน้าเว็บไม่สำเร็จ',
          },
          lang,
        )}
      </h1>
      {/* A full load: Next.js's own reset() does not ask the server again. */}
      <Button onClick={() => window.location.reload()}>
        {inLang(
          { EN: 'Try again', RU: 'Попробовать ещё раз', TH: 'ลองอีกครั้ง' },
          lang,
        )}
      </Button>
    </div>
  );
}
