import { cn } from '../../lib/cn.js';

export function Logo({ compact = false, className }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        className="grid h-9 w-9 shrink-0 place-items-center rounded-[0.7rem] bg-accent shadow-card"
        aria-hidden="true"
      >
        <div className="space-y-[3px]">
          <span className="block h-[2.5px] w-[18px] rounded-full bg-accent-ink" />
          <span className="block h-[2.5px] w-[13px] rounded-full bg-accent-ink/85" />
          <span className="block h-[2.5px] w-[8px] rounded-full bg-accent-ink/65" />
        </div>
      </div>
      {!compact ? (
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-5 tracking-tight text-ink">
            LifeOS
          </p>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Personal workspace
          </p>
        </div>
      ) : null}
    </div>
  );
}
