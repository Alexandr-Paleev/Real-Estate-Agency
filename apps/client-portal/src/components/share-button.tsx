'use client';

import { useState } from 'react';
import { inLang, type Texts } from '@/lib/labels';
import { Button } from './ui/button';

const SHARE: Texts = { EN: 'Share', RU: 'Поделиться', TH: 'แชร์' };
const COPIED: Texts = {
  EN: 'Link copied',
  RU: 'Ссылка скопирована',
  TH: 'คัดลอกลิงก์แล้ว',
};
// A browser can refuse the clipboard, and has none on a page without https.
const REFUSED: Texts = {
  EN: 'Copy it from the address bar',
  RU: 'Скопируйте из адресной строки',
  TH: 'คัดลอกจากแถบที่อยู่',
};

export function ShareButton({ title, lang }: { title: string; lang: string }) {
  const [label, setLabel] = useState(SHARE);

  const share = async () => {
    const url = window.location.href;
    // A phone has a menu for this, not every computer does.
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined); // closed
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setLabel(COPIED);
    } catch {
      setLabel(REFUSED);
    }
  };

  return (
    <Button variant="outline" onClick={share}>
      {inLang(label, lang)}
    </Button>
  );
}
