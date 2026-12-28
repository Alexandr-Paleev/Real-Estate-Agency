import './global.css';
import { headers } from 'next/headers';
import { Providers } from '@/components/providers';
import { SITE_URL } from '@/lib/addresses';

export const metadata = {
  title: 'Phuket Estate',
  metadataBase: new URL(SITE_URL),
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={(await headers()).get('x-lang') ?? 'en'}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
