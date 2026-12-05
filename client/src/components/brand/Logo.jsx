import { cn } from '../../lib/cn.js';

export function Logo({ compact = false, className }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <img className="h-9 w-9 shrink-0" src="/favicon.svg" alt="" />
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
