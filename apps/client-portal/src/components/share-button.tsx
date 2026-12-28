'use client';

import { useState } from 'react';
import { inLang } from '@/lib/labels';
import { Button } from './ui/button';

export function ShareButton({ title, lang }: { title: string; lang: string }) {
  const [isCopied, setIsCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    // A phone has a menu for this, not every computer does.
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined); // closed
      return;
    }
    await navigator.clipboard.writeText(url);
    setIsCopied(true);
  };

  return (
    <Button variant="outline" onClick={share}>
      {isCopied
        ? inLang(
            { EN: 'Link copied', RU: 'Ссылка скопирована', TH: 'คัดลอกลิงก์แล้ว' },
            lang,
          )
        : inLang({ EN: 'Share', RU: 'Поделиться', TH: 'แชร์' }, lang)}
    </Button>
  );
}
