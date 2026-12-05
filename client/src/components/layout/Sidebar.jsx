import { NavLink } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { Logo } from '../brand/Logo.jsx';
import { Badge } from '../ui/Badge.jsx';
import { cn } from '../../lib/cn.js';
import { getInitials } from '../../lib/format.js';
import { NAV_GROUPS } from './navItems.js';

function itemClasses(isActive, collapsed) {
  return cn(
    'sidebar-nav-item group relative flex h-9 items-center rounded-full text-[13px] font-medium transition-[color,background-color,box-shadow] duration-200',
    collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5',
    isActive
      ? 'is-active bg-accent-soft/80 text-accent shadow-sm ring-1 ring-inset ring-accent/20'
      : 'text-muted hover:bg-surface-muted hover:text-ink',
  );
}

export function SidebarContent({ user, settings, onNavigate, collapsed = false }) {
  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center',
          collapsed ? 'justify-center px-2' : 'px-5',
        )}
      >
        <Logo compact={collapsed} />
      </div>

      <nav
        className={cn(
          'scrollbar-thin flex-1 overflow-y-auto pb-5',
          collapsed ? 'px-2' : 'px-3',
        )}
        aria-label="Main navigation"
      >
        <div className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p
                className={cn(
                  'mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-faint',
                  collapsed && 'sr-only',
                )}
              >
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  if (!item.enabled) {
                    return (
                      <div
                        key={item.label}
                        aria-disabled="true"
                        title="Planned for a later milestone"
                        className={cn(
                          'flex h-9 items-center rounded-control text-[13px] font-medium text-faint',
                          collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5',
                        )}
                      >
                        <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                        <span className={cn('flex-1', collapsed && 'sr-only')}>
                          {item.label}
                        </span>
                        {!collapsed && (
                          <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-faint">
                            Soon
                          </span>
                        )}
                      </div>
                    );
                  }

                  return (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) => itemClasses(isActive, collapsed)}
                    >
                      <Icon
                        className="h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-105 group-active:scale-95"
                        aria-hidden="true"
                      />
                      <span
                        className="sidebar-nav-label"
                        aria-hidden={collapsed || undefined}
                      >
                        {item.label}
                      </span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div
        className={cn(
          'shrink-0 border-t border-line',
          collapsed ? 'p-2' : 'p-3',
        )}
      >
        <NavLink
          to="/settings"
          onClick={onNavigate}
          title={collapsed ? 'Settings' : undefined}
          className={({ isActive }) => itemClasses(isActive, collapsed)}
        >
          <Settings
            className="h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:rotate-6"
            aria-hidden="true"
          />
          <span
            className="sidebar-nav-label"
            aria-hidden={collapsed || undefined}
          >
            Settings
          </span>
        </NavLink>

        <div
          className={cn(
            'mt-2 flex rounded-control bg-surface-muted/70 py-2.5',
            collapsed ? 'justify-center px-0' : 'items-center gap-2.5 px-2.5',
          )}
        >
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">
            {getInitials(user?.name)}
          </div>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium leading-4 text-ink">
                  {user?.name || 'Local user'}
                </p>
                <p className="truncate text-[11px] leading-4 text-faint">
                  {settings?.timezone || 'Local workspace'}
                </p>
              </div>
              <Badge variant="accent" className="shrink-0">
                Local
              </Badge>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
