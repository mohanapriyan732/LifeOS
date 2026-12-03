import { NavLink } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { Logo } from '../brand/Logo.jsx';
import { Badge } from '../ui/Badge.jsx';
import { cn } from '../../lib/cn.js';
import { getInitials } from '../../lib/format.js';
import { NAV_GROUPS } from './navItems.js';

function itemClasses(isActive) {
  return cn(
    'group flex h-9 items-center gap-2.5 rounded-control px-2.5 text-[13px] font-medium transition-colors',
    isActive
      ? 'bg-accent-soft text-accent'
      : 'text-muted hover:bg-surface-muted hover:text-ink',
  );
}

export function SidebarContent({ user, settings, onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Logo />
      </div>

      <nav
        className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-5"
        aria-label="Main navigation"
      >
        <div className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-faint">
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
                        className="flex h-9 items-center gap-2.5 rounded-control px-2.5 text-[13px] font-medium text-faint"
                      >
                        <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                        <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-faint">
                          Soon
                        </span>
                      </div>
                    );
                  }

                  return (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={onNavigate}
                      className={({ isActive }) => itemClasses(isActive)}
                    >
                      <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) => itemClasses(isActive)}
        >
          <Settings className="h-[17px] w-[17px]" aria-hidden="true" />
          <span>Settings</span>
        </NavLink>

        <div className="mt-2 flex items-center gap-2.5 rounded-control bg-surface-muted/70 px-2.5 py-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">
            {getInitials(user?.name)}
          </div>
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
        </div>
      </div>
    </div>
  );
}
