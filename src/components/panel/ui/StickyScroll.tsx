'use client';
// Contenedor con desplazamiento horizontal y una barra FIJA al borde inferior de la pantalla
// (sticky), sincronizada con el contenido. Sirve para tableros anchos y altos: no hay que bajar
// hasta el final para mover el tablero de lado. Los botones avanzan de a una columna (`step`).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function StickyScroll({ children, className = '', step = 288, label = 'Desplazar' }: { children: ReactNode; className?: string; step?: number; label?: string }) {
  const content = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  // Quién manda en la sincronización: el lado que el usuario está tocando. El otro solo lo sigue.
  const leader = useRef<'content' | 'bar'>('content');
  const [size, setSize] = useState({ scroll: 0, client: 0, left: 0 });

  // Mide el ancho total del contenido (cambia al filtrar o al cambiar el tamaño de la ventana).
  useEffect(() => {
    const el = content.current;
    if (!el) return;
    const measure = () => setSize({ scroll: el.scrollWidth, client: el.clientWidth, left: el.scrollLeft });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, []);

  // Sincroniza en proporción (la barra es más angosta que el tablero). Solo el lado "líder"
  // mueve al otro: así el eco de la sincronización no interrumpe un desplazamiento suave.
  const follow = (from: HTMLDivElement | null, to: HTMLDivElement | null, side: 'content' | 'bar') => {
    if (!from || !to || leader.current !== side) return;
    const fromRange = from.scrollWidth - from.clientWidth;
    const toRange = to.scrollWidth - to.clientWidth;
    const target = fromRange > 0 ? (from.scrollLeft / fromRange) * toRange : 0;
    if (Math.abs(to.scrollLeft - target) > 2) to.scrollLeft = target;
    const el = content.current;
    if (el) setSize({ scroll: el.scrollWidth, client: el.clientWidth, left: el.scrollLeft });
  };

  const overflow = size.scroll > size.client + 1;
  const atStart = size.left <= 1;
  const atEnd = size.left >= size.scroll - size.client - 1;
  const move = (direction: 1 | -1) => {
    leader.current = 'content';
    content.current?.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <div>
      <div
        ref={content}
        onScroll={() => follow(content.current, bar.current, 'content')}
        onPointerDown={() => (leader.current = 'content')}
        onWheel={() => (leader.current = 'content')}
        onTouchStart={() => (leader.current = 'content')}
        onFocus={() => (leader.current = 'content')}
        // La barra nativa del contenido se oculta: la que se usa es la fija de abajo.
        className={`overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
      >
        {children}
      </div>
      {overflow && (
        <div className="sticky bottom-0 z-20 -mx-4 flex items-center gap-2 border-t border-celeste bg-white/95 px-4 py-2 backdrop-blur sm:-mx-7 sm:px-7">
          <button type="button" onClick={() => move(-1)} disabled={atStart} aria-label={`${label} a la izquierda`} className="panel-btn panel-btn-outline size-8 shrink-0 px-0">
            <ChevronLeft className="size-4" />
          </button>
          <div ref={bar} onScroll={() => follow(bar.current, content.current, 'bar')}
            onPointerDown={() => (leader.current = 'bar')}
            onWheel={() => (leader.current = 'bar')}
            onTouchStart={() => (leader.current = 'bar')} className="panel-scrollbar min-w-0 flex-1 overflow-x-scroll" aria-hidden="true">
            {/* Ancho proporcional: el "pulgar" de la barra mide lo mismo que la parte visible del tablero. */}
            <div style={{ width: `${(size.scroll / Math.max(size.client, 1)) * 100}%`, height: 1 }} />
          </div>
          <button type="button" onClick={() => move(1)} disabled={atEnd} aria-label={`${label} a la derecha`} className="panel-btn panel-btn-outline size-8 shrink-0 px-0">
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
