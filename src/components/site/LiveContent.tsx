'use client';
// Actualiza la página sola cuando el contenido cambia, sin recargar (router.refresh conserva
// el scroll, lo escrito en los formularios y el chat abierto).
// 1. Al instante: aviso del panel abierto en otra pestaña del mismo navegador (BroadcastChannel).
// 2. Para cualquier visitante: cada `interval` ms, solo con la pestaña visible, compara la versión.
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { LIVE_CHANNEL } from '@/lib/live-content';

export function LiveContent({ version, interval = 20_000 }: { version: string; interval?: number }) {
  const router = useRouter();
  const current = useRef(version);
  const refreshing = useRef(false);

  // Después de un refresh, la página llega con la versión nueva.
  useEffect(() => {
    current.current = version;
    refreshing.current = false;
  }, [version]);

  useEffect(() => {
    const refresh = () => {
      if (refreshing.current) return;
      refreshing.current = true;
      router.refresh();
      setTimeout(() => (refreshing.current = false), 3000); // por si la versión no cambió
    };

    async function check() {
      if (document.visibilityState !== 'visible') return;
      try {
        const response = await fetch('/api/content-version', { cache: 'no-store' });
        if (!response.ok) return;
        const { version: latest } = (await response.json()) as { version: string | null };
        if (latest && latest !== current.current) refresh();
      } catch {
        // sin conexión: se intenta en la siguiente vuelta
      }
    }

    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(LIVE_CHANNEL) : null;
    if (channel) channel.onmessage = () => refresh();
    const timer = setInterval(check, interval);
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      channel?.close();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [router, interval]);

  return null;
}
