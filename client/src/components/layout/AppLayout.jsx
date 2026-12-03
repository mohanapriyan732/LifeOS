import { useCallback, useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext.jsx';
import { Logo } from '../brand/Logo.jsx';
import { ErrorState } from '../ui/ErrorState.jsx';
import { Button } from '../ui/Button.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { MobileNav } from './MobileNav.jsx';
import { SidebarContent } from './Sidebar.jsx';

function FullPageLoading() {
  return (
    <div className="min-h-screen bg-canvas" role="status" aria-label="Loading LifeOS">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-8 sm:px-8">
        <Logo />
        <div className="mt-16 max-w-2xl space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-80 max-w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      </div>
    </div>
  );
}

function ConnectionError({ error, onRetry }) {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-5 py-10">
        <Logo className="mb-8" />
        <div className="rounded-card border border-line bg-surface shadow-card">
          <ErrorState
            title="Could not connect to your local workspace"
            description={
              error?.message ||
              'The LifeOS API is not reachable. Start the app with "npm run dev" and try again.'
            }
            onRetry={onRetry}
            retryLabel="Reconnect"
          />
          <div className="border-t border-line px-6 py-4 text-center text-xs leading-5 text-faint">
            Your data is stored locally. No information leaves this computer.
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { user, settings, loading, error, refetch } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const openMobile = useCallback(() => setMobileOpen(true), []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (loading) return <FullPageLoading />;
  if (error || !settings) {
    return <ConnectionError error={error} onRetry={refetch} />;
  }

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-popover"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
        <SidebarContent user={user} settings={settings} />
      </aside>

      <MobileNav
        open={mobileOpen}
        onClose={closeMobile}
        user={user}
        settings={settings}
      />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-canvas/95 px-4 backdrop-blur sm:px-6 lg:hidden">
          <Logo />
          <Button
            variant="ghost"
            size="sm"
            onClick={openMobile}
            aria-label="Open navigation"
            className="-mr-1 px-2.5"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
