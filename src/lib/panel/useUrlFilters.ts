'use client';
// Filtros guardados en la URL (?status=NUEVO&page=2): se pueden recargar, compartir y usar "atrás".
import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export function useUrlFilters<K extends string>(keys: readonly K[]) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const values = useMemo(
    () => Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params, keys.join(',')],
  );

  // Cambiar un filtro vuelve a la página 1 (salvo que se esté cambiando la página).
  const set = useCallback(
    (changes: Partial<Record<K, string | null>>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes) as [string, string | null | undefined][]) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      // Abrir una ficha (?lead=, ?id=) o cambiar de vista no cambia la página; un filtro sí.
      if (Object.keys(changes).some((k) => !['page', 'lead', 'id', 'view'].includes(k))) next.delete('page');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  return { values, set };
}
