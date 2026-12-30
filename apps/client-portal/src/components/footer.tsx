import Link from 'next/link';
import { pagePath } from '@/lib/addresses';
import { DEMO, inLang } from '@/lib/labels';

const CODE = 'https://github.com/Alexandr-Paleev/Real-Estate-Agency';

export function Footer({ lang }: { lang: string }) {
  return (
    <footer className="border-t bg-white">
      <div className="container mx-auto flex flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted-foreground">
        <p className="mr-auto">{inLang(DEMO, lang)}</p>
        <Link href={pagePath(lang, '/privacy')} className="underline">
          {inLang(
            {
              EN: 'Your personal data',
              RU: 'Ваши персональные данные',
              TH: 'ข้อมูลส่วนบุคคลของคุณ',
            },
            lang,
          )}
        </Link>
        <a href={CODE} className="underline">
          {inLang(
            {
              EN: 'Code on GitHub',
              RU: 'Код на GitHub',
              TH: 'โค้ดบน GitHub',
            },
            lang,
          )}
        </a>
      </div>
    </footer>
  );
}
