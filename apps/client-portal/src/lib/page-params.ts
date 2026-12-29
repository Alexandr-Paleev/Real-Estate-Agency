import { useSearchParams } from 'next/navigation';

/**
 * The visitor's filters from the address. On Vercel the server also sees the
 * lang that the middleware adds. The browser does not, and both must render
 * the same page.
 */
export function usePageParams() {
  const params = new URLSearchParams(useSearchParams() ?? '');
  params.delete('lang');
  return params;
}
