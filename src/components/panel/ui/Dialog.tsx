'use client';
// Diálogo accesible con <dialog> nativo: atrapa el foco, cierra con Esc y oscurece el fondo.
// variant="side" lo muestra como panel lateral (para fichas de detalle).
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'center' | 'side';
  size?: 'md' | 'lg';
};

export function Dialog({ open, onClose, title, description, children, footer, variant = 'center', size = 'md' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const layout =
    variant === 'side'
      ? 'ml-auto mr-0 h-dvh max-h-dvh w-full max-w-xl rounded-none sm:rounded-l-2xl'
      : `m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-2xl ${size === 'lg' ? 'max-w-3xl' : 'max-w-lg'}`;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      aria-labelledby="dialog-title"
      className={`panel-dialog bg-white p-0 text-noche shadow-2xl ${layout}`}
    >
      {open && (
        <div className="flex h-full max-h-[inherit] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-celeste px-6 py-5">
            <div className="min-w-0">
              <h2 id="dialog-title" className="font-display text-xl font-bold">{title}</h2>
              {description && <p className="mt-1 text-sm text-acero-oscuro">{description}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="panel-btn panel-btn-ghost size-9 shrink-0 px-0">
              <X className="size-5" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-celeste px-6 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

// Confirmación para acciones que no se pueden deshacer.
export function ConfirmDialog({
  open, onClose, onConfirm, title, message, confirmLabel = 'Confirmar', danger = false, loading = false,
}: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: ReactNode; confirmLabel?: string; danger?: boolean; loading?: boolean }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="panel-btn panel-btn-outline h-11" onClick={onClose} disabled={loading}>Cancelar</button>
          <button type="button" className={`panel-btn h-11 ${danger ? 'panel-btn-danger' : 'panel-btn-primary'}`} onClick={onConfirm} disabled={loading} aria-busy={loading || undefined}>
            {loading ? 'Procesando…' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-sm leading-6 text-noche">{message}</div>
    </Dialog>
  );
}
