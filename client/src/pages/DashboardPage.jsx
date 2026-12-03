import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  Coins,
  Database,
  FolderKanban,
  Globe2,
  GraduationCap,
  ListChecks,
  Repeat2,
  Settings,
  Sparkles,
  StickyNote,
  Sun,
  Target,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { buttonStyles } from '../components/ui/Button.jsx';
import {
  formatCurrency,
  formatDateLong,
  formatWeekStart,
  getGreeting,
} from '../lib/format.js';

const UPCOMING_MODULES = [
  {
    label: 'Tasks',
    description: 'Plan, prioritise and complete your day.',
    icon: ListChecks,
  },
  {
    label: 'Projects',
    description: 'Keep long-running work moving forward.',
    icon: FolderKanban,
  },
  {
    label: 'Study',
    description: 'Track subjects, topics and study sessions.',
    icon: GraduationCap,
  },
  {
    label: 'Finance',
    description: 'Understand income, spending and savings.',
    icon: Wallet,
  },
  {
    label: 'Habits',
    description: 'Build consistency with honest streaks.',
    icon: Repeat2,
  },
  {
    label: 'Goals',
    description: 'Turn long-term intentions into milestones.',
    icon: Target,
  },
  {
    label: 'Calendar',
    description: 'See every deadline in one place.',
    icon: CalendarDays,
  },
  {
    label: 'Notes',
    description: 'Capture ideas and keep them searchable.',
    icon: StickyNote,
  },
];

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-faint">{label}</p>
        <p className="truncate text-sm font-medium text-ink">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, settings } = useSettings();

  const greeting = getGreeting(user?.name, settings?.timezone);
  const dateLabel = formatDateLong(new Date(), settings?.timezone);
  const firstName = (user?.name || '').trim().split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Today"
        title={`${greeting}.`}
        description={dateLabel}
        actions={
          <Link
            to="/settings"
            className={buttonStyles({ variant: 'secondary', size: 'md' })}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Workspace settings
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardContent className="p-0">
            <div className="grid md:grid-cols-[1.55fr_1fr]">
              <div className="p-6 sm:p-8">
                <Badge variant="accent">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Local workspace ready
                </Badge>
                <h2 className="mt-4 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                  A calmer way to run your day.
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                  {firstName
                    ? `${firstName}, your account and preferences are connected to the local database.`
                    : 'Your account and preferences are connected to the local database.'}{' '}
                  This dashboard will fill with today&apos;s tasks, deadlines,
                  habits, study progress and finances as each module is built.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <Link
                    to="/settings"
                    className={buttonStyles({ variant: 'primary', size: 'md' })}
                  >
                    Personalise your workspace
                  </Link>
                  <span className="inline-flex items-center gap-1.5 text-xs text-faint">
                    <Database className="h-3.5 w-3.5" aria-hidden="true" />
                    Stored locally
                  </span>
                </div>
              </div>

              <div className="border-t border-line bg-surface-muted/55 p-6 sm:p-8 md:border-l md:border-t-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-faint">
                  Connected
                </p>
                <ul className="mt-3 space-y-3">
                  {[
                    'Local account',
                    'SQLite database',
                    'Workspace preferences',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-ink"
                    >
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-positive-soft text-positive">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-5 border-t border-line pt-4 text-xs leading-5 text-faint">
                  No account registration, bank connection or paid service is
                  required.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workspace details</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-line py-2">
            <DetailRow
              icon={UserRound}
              label="Local account"
              value={user?.email || 'Not available'}
            />
            <DetailRow
              icon={Globe2}
              label="Time zone"
              value={settings?.timezone || 'UTC'}
            />
            <DetailRow
              icon={Coins}
              label="Currency"
              value={formatCurrency(0, settings?.currency)}
            />
            <DetailRow
              icon={CalendarDays}
              label="Week starts on"
              value={formatWeekStart(settings?.weekStartsOn)}
            />
            <DetailRow icon={Sun} label="Theme" value="Light" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Your modules</CardTitle>
            <p className="mt-1 text-sm leading-6 text-muted">
              LifeOS grows one module at a time. Nothing below is showing
              demonstration data.
            </p>
          </div>
          <Badge variant="neutral" className="mt-0.5 shrink-0">
            Roadmap
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
            {UPCOMING_MODULES.map((module) => {
              const Icon = module.icon;
              return (
                <div key={module.label} className="flex items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-surface-muted text-muted">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-ink">
                        {module.label}
                      </p>
                      <span className="text-[10px] font-medium uppercase tracking-wide text-faint">
                        Planned
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-5 text-muted">
                      {module.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
