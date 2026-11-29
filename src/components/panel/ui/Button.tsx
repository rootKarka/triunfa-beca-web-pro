import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';

type Variant = 'primary' | 'gold' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'icon';

const SIZES: Record<Size, string> = { sm: 'h-9 px-3 text-[13px]', md: 'h-11', icon: 'size-10 px-0' };

export function Button({
  variant = 'primary', size = 'md', loading = false, className = '', children, disabled, type = 'button', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean; children?: ReactNode }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`panel-btn panel-btn-${variant} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
