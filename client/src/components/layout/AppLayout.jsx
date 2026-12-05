import { useEffect, useRef, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { getInitials } from '../../lib/format.js';
import { Logo } from '../brand/Logo.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';
import { ErrorState } from '../ui/ErrorState.jsx';
import { Button } from '../ui/Button.jsx';
import { MobileNav } from './MobileNav.jsx';
import { SidebarContent } from './Sidebar.jsx';

// Portal roots used by CommandPalette, ToastContainer, KeyboardShortcutsHelp
const portalRootIds = ['command-palette-root', 'toast-container-root', 'shortcuts-help-root'];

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

// TopBar component - sticky header with global search, theme toggle, and user menu
function TopBar({ collapsed, setCollapsed, theme, toggleTheme, user, setMobileOpen }) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const userMenuRef = useRef(null);
  const userMenuButtonRef = useRef(null);
  const searchInputRef = useRef(null);
  const sidebarInset = collapsed ? 'lg:pl-16' : 'lg:pl-64';

  useEffect(() => {
    if (!userMenuOpen) return;
    const handlePointerDown = (event) => {
      if (!userMenuRef.current?.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
        userMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  return (
    <header
      className={`sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-canvas/95 px-4 sm:px-6 ${sidebarInset} backdrop-blur transition-colors hover:bg-canvas/98 data-[state=collapsed]:h-14`}
    >
      <div className="flex items-center gap-3">
        {/* Mobile: open slide-up nav sheet */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          className="lg:hidden rounded-full bg-surface-focus transition-colors hover:bg-surface-muted focus-visible:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>

        {/* Desktop: collapse/expand the sidebar rail */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="max-lg:hidden rounded-full bg-surface-focus transition-colors hover:bg-surface-muted focus-visible:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
        <Logo className="lg:hidden" />

        {/* Global Search - expands on focus */}
        <div className="relative flex-1 max-w-xs">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 shrink-0 text-faint"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={searchInputRef}
            type="search"
            className="w-full px-10 py-2 pl-10 rounded-xl border border-line bg-surface-focus placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-app-accent focus:ring-offset-canvas transition-colors"
            placeholder="Global search..."
            aria-label="Global search"
            autoComplete="off"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onFocus={(e) => e.target.classList.add('expanded')}
            onBlur={(e) => e.target.classList.remove('expanded')}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full"
            aria-label="Clear search"
            disabled={!searchQuery}
            onClick={() => {
              setSearchQuery('');
              searchInputRef.current?.focus();
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="rounded-full bg-surface-focus transition-colors hover:bg-surface-muted focus-visible:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span className="text-[9px] font-semibold uppercase tracking-wider">D</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span className="text-[9px] font-semibold uppercase tracking-wider">L</span>
            </>
          )}
        </Button>

        {/* User menu */}
        <div className="relative" ref={userMenuRef}>
          <Button
            variant="ghost"
            size="icon"
            aria-label="User menu"
            aria-haspopup="menu"
            aria-expanded={userMenuOpen}
            className="rounded-full bg-surface-focus transition-colors hover:bg-surface-muted focus-visible:ring-2 focus:ring-ring focus:ring-offset-2"
            onClick={() => setUserMenuOpen((open) => !open)}
            ref={userMenuButtonRef}
          >
            <div className="relative shrink-0">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                {getInitials(user?.name)}
              </span>
              <svg
                className="absolute -bottom-0.5 -right-0.5 h-5 w-5 shrink-0 text-faint"
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </div>
          </Button>
          {userMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-48 rounded-xl bg-surface shadow-xl p-2 origin-top-right z-50 border border-line animate-in fade-in zoom-in-95 duration-100"
              role="menu"
              aria-label="User menu"
            >
              <div className="px-3 py-2 border-b border-line mb-1">
                <p className="text-sm font-semibold text-ink">
                  {user?.name || 'Local user'}
                </p>
                <p className="text-xs text-faint truncate">
                  {user?.email || 'Local workspace'}
                </p>
              </div>
              <div className="space-y-1">
                <Link
                  to="/settings"
                  role="menuitem"
                  className="block w-full rounded-lg px-3 py-2 text-sm text-ink hover:bg-surface-muted"
                  onClick={() => setUserMenuOpen(false)}
                >
                  Account settings
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function AppLayout() {
  const { user, settings, loading, error, refetch } = useSettings();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Sidebar width classes based on collapsed state
  // Expanded: w-64 (full sidebar), Collapsed: w-16 (rail)
  const sidebarWidth = collapsed ? 'w-16' : 'w-64';
  const mainContentLayout = collapsed
    ? 'lg:ml-16 lg:w-[calc(100%-4rem)]'
    : 'lg:ml-64 lg:w-[calc(100%-16rem)]';

  useEffect(() => {
    // When pathname changes, close mobile nav and reset sidebar
    setMobileOpen(false);
    // Optionally reset sidebar on navigation
    // setCollapsed(false);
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

      {/* Collapsible Sidebar */}
      <aside
        data-collapsed={collapsed}
        className={`fixed inset-y-0 left-0 z-30 ${sidebarWidth} border-r border-line bg-surface transition-[width] duration-300 ease-out max-lg:hidden`}
      >
        <div className="h-full flex flex-col">
          <SidebarContent
            user={user}
            settings={settings}
            collapsed={collapsed}
          />
        </div>
      </aside>

      {/* Top bar with global search, theme toggle, and user menu */}
      <TopBar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        theme={theme}
        toggleTheme={toggleTheme}
        user={user}
        setMobileOpen={setMobileOpen}
      />

      <main
        id="main-content"
        className={`w-full ${mainContentLayout}`}
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:py-10">
          <Outlet />
        </div>
      </main>

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        user={user}
        settings={settings}
      />
    </div>
  );
}
