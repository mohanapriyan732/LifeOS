import { cn } from '../../lib/cn.js';

export function SegmentedControl({
  options,
  value,
  onChange,
  label,
  className,
  activeClassName = 'bg-accent-soft text-accent',
}) {
  return (
    <div
      className={cn(
        'scrollbar-thin flex max-w-full items-center gap-1 overflow-x-auto rounded-control border border-line bg-surface p-1',
        className,
      )}
      role="group"
      aria-label={label}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[0.45rem] px-2.5 text-[13px] font-medium transition-colors',
              active
                ? activeClassName
                : 'text-muted hover:bg-surface-muted hover:text-ink',
            )}
          >
            {option.label}
            {option.count !== undefined ? (
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] font-semibold leading-4',
                  active ? 'bg-accent/10' : 'bg-surface-muted',
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
