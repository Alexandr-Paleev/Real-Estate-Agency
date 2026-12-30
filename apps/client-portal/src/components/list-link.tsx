'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { pagePath } from '@/lib/addresses';
import { useListFilters } from '@/lib/list-filters';

interface ListLinkProps {
  lang: string;
  children: ReactNode;
}

/** Leads back to the list with the filters the visitor left there. */
export function ListLink({ lang, children }: ListLinkProps) {
  const query = useListFilters();
  return <Link href={pagePath(lang) + (query && `?${query}`)}>{children}</Link>;
}
