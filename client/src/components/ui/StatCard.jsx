import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';
import { Card } from './Card.jsx';

const iconTones = {
  accent: 'bg-accent-soft text-accent',
  positive: 'bg-positive-soft text-positive',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  neutral: 'bg-surface-muted text-muted',
};

export function StatCard({ icon: Icon, label, value, hint, tone = 'neutral', to }) {
  const content = (
    <Card
      interactive={Boolean(to)}
      className="flex h-full items-start gap-3 p-4 transition-colors hover:border-line-strong sm:p-5"
    >
      {Icon ? (
        <span
          className={cn(
            'grid h-10 w-10 shrink-0 place-items-center rounded-full',
            iconTones[tone] ?? iconTones.neutral,
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p
          key={String(value)}
          className="stat-card__value mt-0.5 truncate font-mono text-xl font-semibold tracking-tight tabular-nums text-ink"
        >
          {value}
        </p>
        {hint ? <p className="mt-0.5 truncate text-xs text-faint">{hint}</p> : null}
      </div>
    </Card>
  );

  return to ? (
    <Link to={to} className="block h-full">
      {content}
    </Link>
  ) : (
    content
  );
}
