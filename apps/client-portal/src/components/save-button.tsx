'use client';

import { inLang } from '@/lib/labels';
import { useSaved } from '@/lib/saved';

interface SaveButtonProps {
  id: string;
  lang: string;
  className?: string;
}

export function SaveButton({ id, lang, className = '' }: SaveButtonProps) {
  const { ids, toggle } = useSaved();
  const isSaved = ids.includes(id);

  return (
    <button
      onClick={() => toggle(id)}
      aria-pressed={isSaved}
      aria-label={inLang({ EN: 'Save', RU: 'Сохранить', TH: 'บันทึก' }, lang)}
      className={`h-10 w-10 rounded-full border bg-background text-xl leading-none ${
        isSaved ? 'text-red-600' : 'text-muted-foreground'
      } ${className}`}
    >
      {isSaved ? '♥' : '♡'}
    </button>
  );
}
