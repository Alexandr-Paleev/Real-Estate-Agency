import './global.css';
import { headers } from 'next/headers';
import { Footer } from '@/components/footer';
import { Providers } from '@/components/providers';
import { SITE_URL } from '@/lib/addresses';
import { getBahtPerDollar } from '@/lib/dollars';

export const metadata = {
  title: 'Phuket Estate',
  metadataBase: new URL(SITE_URL),
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = (await headers()).get('x-lang') ?? 'en';
  return (
    <html lang={lang}>
      <body>
        <Providers bahtPerDollar={await getBahtPerDollar()}>
          {children}
        </Providers>
        <Footer lang={lang.toUpperCase()} />
      </body>
    </html>
  );
}
