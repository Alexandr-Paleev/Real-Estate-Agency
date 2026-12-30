'use client';

import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { setFilters } from './filters';
import { Button } from './ui/button';

const TEXTS = {
  EN: {
    label: 'Search in your own words',
    example: 'villa, 3 bedrooms, up to 50 million',
    find: 'Find',
    failed: 'This did not work. Please choose the filters below.',
  },
  RU: {
    label: 'Поиск своими словами',
    example: 'вилла, 3 спальни, до 50 млн',
    find: 'Найти',
    failed: 'Не получилось. Выберите фильтры ниже.',
  },
  TH: {
    label: 'ค้นหาด้วยคำพูดของคุณ',
    example: 'วิลล่า 3 ห้องนอน ไม่เกิน 50 ล้าน',
    find: 'ค้นหา',
    failed: 'ไม่สำเร็จ กรุณาเลือกตัวกรองด้านล่าง',
  },
};

/** Fills in the filters: the visitor sees what was understood. */
export function WordSearch({ lang }: { lang: string }) {
  const t = TEXTS[lang === 'RU' || lang === 'TH' ? lang : 'EN'];
  const mutation = useMutation({
    mutationFn: async (words: FormDataEntryValue | null) => {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words }),
      });
      if (!res.ok) throw new Error(`Search failed: ${res.status}`);
      const found: Record<string, string> = await res.json();
      if (!Object.keys(found).length) throw new Error('Nothing understood');
      setFilters(new URLSearchParams(found));
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutation.mutate(new FormData(event.currentTarget).get('words'));
  };

  return (
    <form onSubmit={handleSubmit} className="mb-4">
      <label className="text-sm text-muted-foreground">
        {t.label}
        <span className="mt-1 flex gap-2">
          <input
            name="words"
            required
            maxLength={200}
            placeholder={t.example}
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" disabled={mutation.isPending} className="h-11">
            {t.find}
          </Button>
        </span>
      </label>
      {mutation.isError && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t.failed}
        </p>
      )}
    </form>
  );
}
