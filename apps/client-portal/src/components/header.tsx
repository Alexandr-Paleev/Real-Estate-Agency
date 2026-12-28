'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { pagePath } from '@/lib/addresses';

interface HeaderProps {
  currentLang: string;
}

export function Header({ currentLang }: HeaderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const languages = ['EN', 'TH', 'RU'];

  // The same page with the same filters, in another language.
  const inLanguage = (lang: string) => {
    const query = searchParams.toString();
    return pagePath(lang, pathname.slice(3)) + (query && `?${query}`);
  };

  return (
    <header className="border-b bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link
          href={pagePath(currentLang)}
          className="font-bold text-2xl tracking-tighter hover:opacity-80 transition-opacity"
        >
          Phuket Estate
        </Link>
        <nav className="flex gap-6">
          {languages.map((lang) => (
            // Not a Link: a full load, for the page's own language to change.
            <a
              key={lang}
              href={inLanguage(lang)}
              className={`text-sm font-semibold transition-all hover:text-primary ${
                currentLang === lang
                  ? 'text-primary border-b-2 border-primary pb-1'
                  : 'text-muted-foreground'
              }`}
            >
              {lang}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
