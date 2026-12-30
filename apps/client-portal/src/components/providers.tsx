'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BahtPerDollar } from './price';

interface ProvidersProps {
  bahtPerDollar: number | null;
  children: React.ReactNode;
}

export function Providers({ bahtPerDollar, children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Автоматически обновлять при возврате на вкладку
            refetchOnWindowFocus: true,
            // Данные считаются свежими 10 секунд
            staleTime: 10 * 1000,
            // Повторные попытки при ошибке
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <BahtPerDollar value={bahtPerDollar}>{children}</BahtPerDollar>
    </QueryClientProvider>
  );
}
