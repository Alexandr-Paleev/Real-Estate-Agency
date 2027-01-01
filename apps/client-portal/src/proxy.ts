import { NextResponse, type NextRequest } from 'next/server';

/**
 * Gives each language its own address: /ru/privacy is the page /privacy with
 * lang=RU. An address without a language, or an old one with ?lang=RU, is sent
 * to the one that has it, and /RU/privacy to /ru/privacy.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const [, typed, path] = /^\/(en|ru|th)(\/.*)?$/i.exec(url.pathname) ?? [];
  const lang = typed?.toLowerCase();

  if (!lang) {
    // Not a page: Vercel's counter sends a visit, to an address new in each build.
    if (request.method === 'POST') return NextResponse.next();

    const old = url.searchParams.get('lang')?.toLowerCase() ?? '';
    url.searchParams.delete('lang');
    const page = url.pathname === '/' ? '' : url.pathname;
    url.pathname = `/${['ru', 'th'].includes(old) ? old : 'en'}${page}`;
    return NextResponse.redirect(url);
  }

  if (lang !== typed) {
    url.pathname = `/${lang}${path ?? ''}`;
    return NextResponse.redirect(url);
  }

  url.pathname = path ?? '/';
  url.searchParams.set('lang', lang.toUpperCase());
  const headers = new Headers(request.headers);
  headers.set('x-lang', lang); // for <html lang>
  return NextResponse.rewrite(url, { request: { headers } });
}

// Not for the API, what Next.js serves itself, and files.
export const config = { matcher: '/((?!api/|_next/|.*\\.).*)' };
