import { cn } from '../../lib/cn.js';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}) {
  return (
    <div
      className={cn(
        'empty-state flex flex-col items-center justify-center px-6 py-12 text-center',
        className,
      )}
    >
      {Icon ? (
        <div className="empty-state__icon mb-4 grid h-11 w-11 place-items-center rounded-full bg-accent-soft text-accent ring-4 ring-surface-muted/50">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
