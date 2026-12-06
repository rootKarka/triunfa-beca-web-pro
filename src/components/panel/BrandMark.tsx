// Marca del panel: mismo logo de la web pública.
import Image from 'next/image';

export function BrandMark({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-2 ring-celeste/40">
        <Image src="/logo.png" alt="" width={40} height={40} className="size-9 object-contain" />
      </span>
      {!compact && (
        <span className={`truncate font-display text-lg font-bold leading-tight ${light ? 'text-celeste' : 'text-noche'}`}>
          Academia Newton
        </span>
      )}
    </span>
  );
}
