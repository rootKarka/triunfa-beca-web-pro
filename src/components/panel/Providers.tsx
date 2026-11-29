'use client';
// TanStack Query: caché de datos del panel. Cada pantalla pide sus datos con useQuery y,
// después de guardar algo, se invalidan las claves afectadas para que todo se actualice solo.
import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/lib/panel/client';
import { ToastProvider } from './ui/Toast';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: true,
            // No se reintentan errores del usuario (400–499): solo fallas de red o del servidor.
            retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
          },
          mutations: { retry: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
