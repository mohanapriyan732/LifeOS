import { cn } from '../../lib/cn.js';

export function Textarea({ className, invalid = false, rows = 4, ...props }) {
  return (
    <textarea
      rows={rows}
      className={cn(
        'w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-sm leading-6 text-ink shadow-card transition-colors placeholder:text-faint hover:border-line-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:bg-surface-muted',
        invalid && 'border-danger/60 focus:border-danger focus:ring-danger/15',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}
