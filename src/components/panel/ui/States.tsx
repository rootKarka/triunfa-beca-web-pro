// Estados comunes: cargando, vacío, error, paginación, encabezados y tarjetas.
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, CloudOff, Inbox } from 'lucide-react';
import { errorMessage } from '@/lib/panel/client';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-celeste/50 ${className}`} />;
}

export function LoadingRows({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="space-y-3 p-5">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-11 w-full" />)}
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-celeste/60 text-marino"><Inbox className="size-5" /></span>
      <p className="font-display text-lg font-bold">{title}</p>
      {message && <p className="mt-1 max-w-sm text-sm text-acero-oscuro">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-alerta/10 text-alerta"><CloudOff className="size-5" /></span>
      <p className="font-display text-lg font-bold">No pudimos cargar la información</p>
      <p className="mt-1 max-w-sm text-sm text-acero-oscuro">{errorMessage(error)}</p>
      {onRetry && <button type="button" onClick={onRetry} className="panel-btn panel-btn-outline mt-5 h-10">Reintentar</button>}
    </div>
  );
}

export function Pagination({ page, totalPages, total, onChange }: { page: number; totalPages: number; total: number; onChange: (page: number) => void }) {
  if (total === 0) return null;
  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-3 border-t border-celeste px-5 py-3 text-sm">
      <p className="text-acero-oscuro">{total} {total === 1 ? 'registro' : 'registros'} · página {page} de {totalPages}</p>
      <div className="flex gap-2">
        <button type="button" className="panel-btn panel-btn-outline size-9 px-0" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Página anterior"><ChevronLeft className="size-4" /></button>
        <button type="button" className="panel-btn panel-btn-outline size-9 px-0" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Página siguiente"><ChevronRight className="size-4" /></button>
      </div>
    </nav>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-acero-oscuro">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, caption, actions, children, className = '' }: { title?: string; caption?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel-card min-w-0 ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6">
          <div>
            {title && <h2 className="font-display text-lg font-bold">{title}</h2>}
            {caption && <p className="mt-0.5 text-xs text-acero-oscuro">{caption}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
