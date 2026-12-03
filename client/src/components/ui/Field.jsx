import { cn } from '../../lib/cn.js';

const fieldBase =
  'h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink shadow-card transition-colors placeholder:text-faint hover:border-line-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted';

const invalidBase =
  'border-danger/60 focus:border-danger focus:ring-danger/15';

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-5 text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, invalid = false, ...props }) {
  return (
    <input
      className={cn(fieldBase, invalid && invalidBase, className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({ className, invalid = false, children, ...props }) {
  return (
    <select
      className={cn(fieldBase, 'pr-8', invalid && invalidBase, className)}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  );
}
