import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ListChecks,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { useSettings } from '../context/SettingsContext.jsx';
import { CALENDAR_TYPES } from '../lib/labels.js';
import {
  addMonths,
  formatDate,
  formatDateWeekday,
  formatMonth,
  monthBounds,
  monthKey,
  todayIso,
} from '../lib/dates.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button, buttonStyles } from '../components/ui/Button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { cn } from '../lib/cn.js';

const TYPE_DOT = {
  task: 'bg-info',
  project: 'bg-accent',
  goal: 'bg-warning',
  exam: 'bg-danger',
  milestone: 'bg-line-strong',
};

const TYPE_LINK = {
  task: '/tasks',
  project: '/projects',
  goal: '/goals',
  exam: '/study',
  milestone: '/goals',
};

export default function CalendarPage() {
  const { settings } = useSettings();
  const weekStartsOn = settings?.weekStartsOn ?? 1;
  const [month, setMonth] = useState(monthKey());
  const [selectedDate, setSelectedDate] = useState(todayIso());

  const bounds = useMemo(() => monthBounds(month), [month]);
  const calendar = useApi(`/calendar?from=${bounds.from}&to=${bounds.to}`);

  const itemsByDate = useMemo(() => {
    const map = new Map();
    for (const item of calendar.data?.items ?? []) {
      const bucket = map.get(item.date) ?? [];
      bucket.push(item);
      map.set(item.date, bucket);
    }
    return map;
  }, [calendar.data]);

  const cells = useMemo(() => {
    const monthStart = dayjs(`${month}-01`);
    const offset = (monthStart.day() - weekStartsOn + 7) % 7;
    const gridStart = monthStart.subtract(offset, 'day');
    return Array.from({ length: 42 }, (_, index) => {
      const date = gridStart.add(index, 'day');
      return {
        date: date.format('YYYY-MM-DD'),
        day: date.date(),
        inMonth: date.format('YYYY-MM') === month,
        today: date.format('YYYY-MM-DD') === todayIso(),
      };
    });
  }, [month, weekStartsOn]);

  const weekdayLabels = useMemo(() => {
    const base = dayjs().day(weekStartsOn);
    return Array.from({ length: 7 }, (_, index) => base.add(index, 'day').format('ddd'));
  }, [weekStartsOn]);

  const selectedItems = itemsByDate.get(selectedDate) ?? [];
  const monthItemCount = calendar.data?.items.length ?? 0;

  function changeMonth(amount) {
    const next = addMonths(month, amount);
    setMonth(next);
    setSelectedDate(`${next}-01`);
  }

  function goToday() {
    const today = todayIso();
    setMonth(monthKey());
    setSelectedDate(today);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Plan"
        title="Calendar"
        description="Every task due date, project deadline, goal target, exam and milestone in one month view."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => changeMonth(-1)} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button variant="secondary" size="sm" onClick={goToday}>
              Today
            </Button>
            <Button variant="secondary" size="sm" onClick={() => changeMonth(1)} aria-label="Next month">
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-ink">{formatMonth(month)}</h2>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
          {Object.entries(CALENDAR_TYPES).map(([type, meta]) => (
            <span key={type} className="inline-flex items-center gap-1.5">
              <span className={cn('h-2 w-2 rounded-full', TYPE_DOT[type])} aria-hidden="true" />
              {meta.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardContent className="p-3 sm:p-4">
            {calendar.loading ? (
              <Skeleton className="h-[28rem]" />
            ) : calendar.error ? (
              <ErrorState
                title="Could not load the calendar"
                description={calendar.error.message}
                onRetry={calendar.refetch}
              />
            ) : (
              <>
                <div className="grid grid-cols-7 gap-1">
                  {weekdayLabels.map((label) => (
                    <div
                      key={label}
                      className="px-1 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-faint"
                    >
                      {label}
                    </div>
                  ))}
                  {cells.map((cell) => {
                    const items = itemsByDate.get(cell.date) ?? [];
                    const selected = cell.date === selectedDate;
                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => setSelectedDate(cell.date)}
                        aria-pressed={selected}
                        aria-label={`${formatDate(cell.date)}, ${items.length} items`}
                        className={cn(
                          'flex min-h-[4.25rem] flex-col rounded-control border p-1.5 text-left transition-colors sm:min-h-[5.25rem]',
                          cell.inMonth
                            ? 'border-line bg-surface hover:border-line-strong'
                            : 'border-transparent bg-surface-muted/35 text-faint hover:bg-surface-muted/60',
                          selected && 'border-accent ring-2 ring-accent/15',
                        )}
                      >
                        <span
                          className={cn(
                            'inline-flex h-5 min-w-5 items-center justify-center self-start rounded-full px-1 text-[11px] font-medium',
                            cell.today
                              ? 'bg-accent text-accent-ink'
                              : cell.inMonth
                                ? 'text-ink'
                                : 'text-faint',
                          )}
                        >
                          {cell.day}
                        </span>
                        <div className="mt-1 space-y-0.5">
                          {items.slice(0, 2).map((item) => (
                            <div key={item.id} className="flex items-center gap-1">
                              <span
                                className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TYPE_DOT[item.type])}
                                aria-hidden="true"
                              />
                              <span className="truncate text-[9px] leading-3 text-muted sm:text-[10px]">
                                {item.title}
                              </span>
                            </div>
                          ))}
                          {items.length > 2 ? (
                            <p className="pl-2.5 text-[9px] font-medium text-faint">
                              +{items.length - 2} more
                            </p>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-right text-[11px] text-faint">
                  {monthItemCount} {monthItemCount === 1 ? 'item' : 'items'} this month
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{formatDateWeekday(selectedDate)}</CardTitle>
              <p className="mt-1 text-sm text-muted">
                {selectedItems.length === 0
                  ? 'Nothing scheduled.'
                  : `${selectedItems.length} ${selectedItems.length === 1 ? 'item' : 'items'}`}
              </p>
            </div>
            <Badge variant="neutral">{formatDate(selectedDate)}</Badge>
          </CardHeader>
          <CardContent className="pt-0">
            {selectedItems.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="A clear day"
                description="No tasks, deadlines or milestones fall on this date."
                className="py-8"
              />
            ) : (
              <ul className="space-y-2">
                {selectedItems.map((item) => {
                  const meta = CALENDAR_TYPES[item.type] ?? CALENDAR_TYPES.milestone;
                  return (
                    <li
                      key={item.id}
                      className="rounded-control border border-line px-3 py-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">{item.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge variant={meta.tone}>{meta.label}</Badge>
                            {item.detail ? (
                              <span className="text-[11px] text-faint">{item.detail}</span>
                            ) : null}
                          </div>
                          {item.context ? (
                            <p className="mt-1 truncate text-xs text-muted">{item.context}</p>
                          ) : null}
                        </div>
                        <Link
                          to={TYPE_LINK[item.type] ?? '/'}
                          className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'shrink-0 px-2' })}
                          aria-label={`Open ${meta.label.toLowerCase()}`}
                        >
                          Open
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex items-start gap-2.5 rounded-control border border-line bg-surface-raised px-4 py-3 text-xs leading-5 text-muted">
        <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
        <p>
          The calendar is read-only and always reflects the records in your other modules. Create
          or edit an item in its own module to move its date.
        </p>
      </div>
    </div>
  );
}
