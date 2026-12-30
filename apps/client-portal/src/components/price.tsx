'use client';

import { createContext, useContext } from 'react';
import { inDollars } from '@/lib/dollars';
import { formatPrice } from '@/lib/property';

/** Baht for one dollar, null when it is not known. */
export const BahtPerDollar = createContext<number | null>(null);

interface PriceProps {
  baht: number;
  lang: string;
  className: string;
}

export function Price({ baht, lang, className }: PriceProps) {
  const dollars = inDollars(baht, lang, useContext(BahtPerDollar));
  return (
    <div>
      <p className={className}>{formatPrice(baht, lang)}</p>
      {dollars && <p className="text-sm text-muted-foreground">{dollars}</p>}
    </div>
  );
}
