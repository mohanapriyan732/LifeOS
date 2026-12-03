import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { buttonStyles } from '../components/ui/Button.jsx';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-surface-muted text-muted">
        <Compass className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">
        404
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
        This page does not exist
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">
        The address may be outdated, or the module has not been added to LifeOS
        yet.
      </p>
      <Link
        to="/"
        className={buttonStyles({ variant: 'secondary', size: 'md', className: 'mt-6' })}
      >
        Return to dashboard
      </Link>
    </div>
  );
}
