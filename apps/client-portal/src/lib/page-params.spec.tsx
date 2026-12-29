import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Header } from '@/components/header';
import { PropertiesView } from '@/components/properties-view';

// What the server gets on Vercel: the middleware's lang is in the query.
// `next start` does not show it, so the browser tests cannot see this.
let query = '';
vi.mock('next/navigation', () => ({
  usePathname: () => '/ru',
  useSearchParams: () => new URLSearchParams(query),
}));

const render = (serverQuery: string) => {
  query = serverQuery;
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <Header currentLang="RU" />
      <PropertiesView initialData={[]} lang="RU" />
    </QueryClientProvider>,
  );
};

describe('usePageParams', () => {
  it('does not take the lang of the middleware for a filter', () => {
    const html = render('lang=RU');
    expect(html).toContain('href="/th"');
    expect(html).not.toContain('Сбросить');
  });

  it('keeps the filters', () => {
    const html = render('beds=3&lang=RU');
    expect(html).toContain('href="/th?beds=3"');
    expect(html).toContain('Сбросить');
  });
});
