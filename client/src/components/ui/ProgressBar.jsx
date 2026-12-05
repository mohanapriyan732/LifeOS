import { cn } from '../../lib/cn.js';

const tones = {
  accent: 'bg-accent',
  positive: 'bg-positive',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
};

export function ProgressBar({
  value = 0,
  tone = 'accent',
  className,
  label,
  size = 'md',
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-surface-muted', size === 'sm' ? 'h-1.5' : 'h-2', className)}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn(
          'progress-bar__fill h-full rounded-full transition-[width] duration-500 ease-out',
          tones[tone] ?? tones.accent,
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
