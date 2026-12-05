import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const variants = {
  primary:
    'bg-accent text-accent-ink hover:bg-accent-hover active:bg-accent-hover',
  secondary:
    'border border-line bg-surface text-ink hover:bg-surface-muted active:bg-surface-muted',
  ghost: 'text-muted hover:bg-surface-muted hover:text-ink',
  danger: 'bg-danger text-white hover:bg-danger/90',
};

const sizes = {
  sm: 'h-9 gap-1.5 px-3 text-[13px]',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-11 gap-2 px-5 text-sm',
  icon: 'h-9 w-9 shrink-0 gap-1 p-0',
  'icon-sm': 'h-7 w-7 shrink-0 gap-0 p-0',
};

export function buttonStyles({ variant = 'primary', size = 'md', className } = {}) {
  return cn(
    'inline-flex select-none items-center justify-center rounded-control font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out',
    'motion-safe:enabled:active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-55',
    variants[variant] ?? variants.primary,
    sizes[size] ?? sizes.md,
    className,
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
}
