import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Flame,
  FolderKanban,
  ListChecks,
  Repeat2,
  StickyNote,
  Target,
  Wallet,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useDndContext } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useApi } from '../hooks/useApi.js';
import { useSettings } from '../context/SettingsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CALENDAR_TYPES } from '../lib/labels.js';
import {
  formatDate,
  formatDateShort,
  formatMinutes,
  relativeDay,
} from '../lib/dates.js';
import {
  formatCurrency,
  formatDateLong,
  getWelcomeMessage,
} from '../lib/format.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button, buttonStyles } from '../components/ui/Button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { DashboardFox, SleepingCatIllustration } from '../components/ui/DashboardArtwork.jsx';
import { cn } from '../lib/cn.js';

const DEADLINE_DOT = {
  task: 'bg-info',
  project: 'bg-accent',
  goal: 'bg-warning',
  exam: 'bg-danger',
  milestone: 'bg-line-strong',
};

const DENSITY_CLASSES = {
  compact: {
    page: 'space-y-4',
    metrics: 'gap-2',
    grid: 'gap-3',
    stack: 'space-y-3',
  },
  comfortable: {
    page: 'space-y-6',
    metrics: 'gap-3',
    grid: 'gap-5',
    stack: 'space-y-5',
  },
  spacious: {
    page: 'space-y-8',
    metrics: 'gap-4',
    grid: 'gap-7',
    stack: 'space-y-7',
  },
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading your dashboard">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-24" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[7fr_5fr]">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

function SectionLink({ to, children }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:underline"
    >
      {children}
      <ArrowRight
        className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

export default function DashboardPage() {
  const { user, settings } = useSettings();
  const currency = settings?.currency ?? 'USD';
  const toast = useToast();
  const dashboard = useApi('/dashboard');
  const [busyKey, setBusyKey] = useState(null);
  const [density, setDensity] = useState('comfortable');
  const [timeRange, setTimeRange] = useState('today');

  const greeting = getWelcomeMessage(user?.name);
  const dateLabel = formatDateLong(new Date(), settings?.timezone);

  // Time range filter helper
  const rangeLabels = {
    today: 'Today',
    this_week: 'This Week',
    this_month: 'This Month',
    all_time: 'All Time',
  };
  const rangeOptions = Object.entries(rangeLabels).map(([value, label]) => ({
    value,
    label,
  }));
  const densityClasses = DENSITY_CLASSES[density];

  // Filter data based on time range
  const filterDataByRange = useCallback((data) => {
    if (!data) return data;
    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const filtered = { ...data };

    // Filter tasks today/overdue/upcoming
    if (filtered.tasks) {
      if (timeRange === 'today') {
        filtered.tasks.today = filtered.tasks.today.filter((task) => {
          const due = new Date(task.dueDate);
          return due >= todayStart && due < new Date(todayStart.getTime() + 86400000);
        });
        filtered.tasks.upcomingCount = 0;
      } else if (timeRange === 'this_week') {
        filtered.tasks.today = filtered.tasks.today.filter((task) => {
          const due = new Date(task.dueDate);
          return due >= weekStart && due < new Date(todayStart.getTime() + 86400000);
        });
        filtered.tasks.upcomingCount = filtered.tasks.openCount;
      } else if (timeRange === 'this_month') {
        filtered.tasks.today = filtered.tasks.today.filter((task) => {
          const due = new Date(task.dueDate);
          return due >= monthStart && due < new Date(todayStart.getTime() + 86400000);
        });
      }
      // all_time shows all tasks unchanged
    }

    // Filter habits
    if (filtered.habitsOverview && timeRange !== 'all_time') {
      // No change needed for habits - they track lifetime streaks
    }

    // Filter finance
    if (filtered.finance) {
      // No time-based filtering for finance balance
    }

    // Filter deadlines
    if (filtered.deadlines && timeRange !== 'all_time') {
      filtered.deadlines = filtered.deadlines.filter((entry) => {
        const entryDate = new Date(entry.date);
        if (timeRange === 'today') {
          return entryDate >= todayStart && entryDate < new Date(todayStart.getTime() + 86400000);
        }
        if (timeRange === 'this_week') {
          return entryDate >= weekStart && entryDate < new Date(todayStart.getTime() + 86400000);
        }
        if (timeRange === 'this_month') {
          return entryDate >= monthStart && entryDate < new Date(todayStart.getTime() + 86400000);
        }
        return true;
      });
    }

    // Filter notes
    if (filtered.notes && timeRange !== 'all_time') {
      const now = new Date();
      if (timeRange === 'today') {
        filtered.notes.recent = filtered.notes.recent.filter((note) => {
          const noteDate = new Date(note.createdAt || note.date || 0);
          return noteDate >= todayStart && noteDate < new Date(todayStart.getTime() + 86400000);
        });
      }
    }

    return filtered;
  }, [timeRange]);

  const data = filterDataByRange(dashboard.data) ?? null;

  async function toggleTask(task) {
    setBusyKey(`task:${task.id}`);
    try {
      await api.patch(`/tasks/${task.id}`, {
        status: task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED',
      });
      dashboard.refetch();
    } catch (error) {
      toast.error(error.message || 'Could not update the task.');
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleHabit(habit) {
    setBusyKey(`habit:${habit.id}`);
    try {
      await api.post(`/habits/${habit.id}/toggle`, {});
      dashboard.refetch();
    } catch (error) {
      toast.error(error.message || 'Could not update the habit.');
    } finally {
      setBusyKey(null);
    }
  }

  // Drag-rearrange state for dashboard widgets
  const [dragOverSet, setDragOverSet] = useState(new Set());
  const [activeUID, setActiveUID] = useState(null);
  const [draggingUID, setDraggingUID] = useState(null);

  const dndContext = useDndContext();

  const dndProps = useDndContext({
    onDragStart: (event) => {
      setDraggingUID(event.current.id);
      setActiveUID(event.current.id);
    },
    onDragOver: (event) => {
      setDragOverSet(new Set([event.current.id]));
    },
    onDragLeave: (event) => {
      setDragOverSet(new Set());
    },
    onDrop: (event) => {
      setDragOverSet(new Set());
    },
    onDragEnd: () => {
      setDraggingUID(null);
      setActiveUID(null);
      setDragOverSet(new Set());
    },
  });

  // Reorder items using arrayMove based on drag end
  // The sortable arrayMove helper is available but needs widget IDs

  return (
    <div className={cn('dashboard-page', densityClasses.page)}>
      <PageHeader
        eyebrow={dateLabel}
        title={`${greeting}.`}
        className="dashboard-hero rounded-card border border-accent/15 bg-surface-raised/75 p-4 shadow-card sm:p-6"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              options={rangeOptions}
              value={timeRange}
              onChange={setTimeRange}
              label="Dashboard time range"
              activeClassName="bg-surface text-ink shadow-card"
            />
            <label className="flex h-9 items-center gap-2 rounded-control border border-line bg-surface px-2.5 text-xs font-medium text-muted">
              <span>View</span>
              <select
                aria-label="Dashboard density"
                className="h-full cursor-pointer bg-transparent text-ink focus:outline-none"
                value={density}
                onChange={(event) => setDensity(event.target.value)}
              >
                <option value="compact">Compact</option>
                <option value="comfortable">Comfortable</option>
                <option value="spacious">Spacious</option>
              </select>
            </label>
          </div>
        }
      />

      {dashboard.loading ? (
        <DashboardSkeleton />
      ) : dashboard.error ? (
        <Card>
          <ErrorState
            title="Could not load your dashboard"
            description={dashboard.error.message}
            onRetry={dashboard.refetch}
          />
        </Card>
      ) : data ? (
        <>
          <div className={cn('grid sm:grid-cols-2 lg:grid-cols-4', densityClasses.metrics)}>
            <StatCard
              icon={ListChecks}
              label="Due today"
              value={data.tasks.todayCount}
              hint={`${data.tasks.openCount} open tasks overall`}
              tone="info"
              to="/tasks"
            />
            <StatCard
              icon={CheckCircle2}
              label="Completed today"
              value={data.completedToday}
              hint={`${data.tasks.completedToday} completed so far`}
              tone="positive"
            />
            <StatCard
              icon={Repeat2}
              label="Habits today"
              value={`${data.habitsOverview.completedToday}/${data.habitsOverview.activeCount}`}
              hint={`${data.habitsOverview.completionRate}% of active habits`}
              tone="warning"
              to="/habits"
            />
            <StatCard
              icon={Clock3}
              label="Study this week"
              value={formatMinutes(data.study.weekMinutes)}
              hint={`${data.study.streak} day study streak`}
              tone="accent"
              to="/study"
            />
          </div>

          <div className={cn('grid lg:grid-cols-[7fr_5fr]', densityClasses.grid)}>
            <Card className="overflow-hidden">
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Today&apos;s tasks</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    {data.tasks.overdueCount > 0
                      ? `${data.tasks.overdueCount} overdue task${data.tasks.overdueCount === 1 ? '' : 's'} need attention.`
                      : 'Everything due today, in one place.'}
                  </p>
                </div>
                <SectionLink to="/tasks">All tasks</SectionLink>
              </CardHeader>
              <CardContent className="px-0 pb-0 pt-2">
                {data.tasks.today.length === 0 ? (
                  <div className="dashboard-task-empty flex flex-col items-center">
                    <SleepingCatIllustration />
                    <EmptyState
                      title="Nothing due today"
                      description="Add a task with today's date, or enjoy the clear runway."
                      action={
                        <Link
                          to="/tasks"
                          className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                        >
                          Add a task
                        </Link>
                      }
                      className="py-3"
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-line border-t border-line">
                    {data.tasks.today.map((task) => {
                      const completed = task.status === 'COMPLETED';
                      const overdue = relativeDay(task.dueDate)?.includes('overdue');
                      return (
                        <li
                          key={task.id}
                          className="flex items-center gap-3 px-5 py-3 sm:px-6"
                        >
                          <input
                            type="checkbox"
                            checked={completed}
                            disabled={busyKey === `task:${task.id}`}
                            onChange={() => toggleTask(task)}
                            aria-label={
                              completed
                                ? `Mark "${task.title}" as not completed`
                                : `Complete "${task.title}"`
                            }
                            className="h-4 w-4 shrink-0 accent-[var(--app-accent)]"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                'truncate text-sm font-medium',
                                completed ? 'text-muted line-through' : 'text-ink',
                              )}
                            >
                              {task.title}
                            </p>
                            <p className="truncate text-[11px] text-faint">
                              {task.category?.name ?? 'No category'}
                              {task.project ? ` · ${task.project.name}` : ''}
                            </p>
                          </div>
                          <Badge
                            variant={
                              task.priority === 'HIGH'
                                ? 'danger'
                                : task.priority === 'MEDIUM'
                                  ? 'info'
                                  : 'neutral'
                            }
                          >
                            {task.priority === 'HIGH'
                              ? 'High'
                              : task.priority === 'MEDIUM'
                                ? 'Medium'
                                : 'Low'}
                          </Badge>
                          {overdue ? <Badge variant="danger">Overdue</Badge> : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            <div className={densityClasses.stack}>
              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle>Habits</CardTitle>
                    <p className="mt-1 text-sm text-muted">
                      {data.habitsOverview.completedToday} of{' '}
                      {data.habitsOverview.activeCount} done today
                    </p>
                  </div>
                  <SectionLink to="/habits">Open</SectionLink>
                </CardHeader>
                <CardContent className="space-y-3 pt-3">
                  {data.habits.length === 0 ? (
                    <EmptyState
                      icon={Repeat2}
                      title="No active habits"
                      description="Add a small routine to build a streak."
                      action={
                        <Link
                          to="/habits"
                          className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                        >
                          Add a habit
                        </Link>
                      }
                      className="py-4"
                    />
                  ) : (
                    data.habits.map((habit) => (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => toggleHabit(habit)}
                        disabled={busyKey === `habit:${habit.id}`}
                        className="flex w-full items-center gap-3 rounded-control border border-line px-3 py-2.5 text-left transition-colors hover:bg-surface-muted/55 disabled:opacity-60"
                        aria-pressed={habit.todayDone}
                      >
                        <span
                          className={cn(
                            'grid h-6 w-6 shrink-0 place-items-center rounded-full border',
                            habit.todayDone
                              ? 'border-transparent text-white'
                              : 'border-line-strong text-transparent',
                          )}
                          style={
                            habit.todayDone
                              ? { backgroundColor: habit.color }
                              : undefined
                          }
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              'block truncate text-sm font-medium',
                              habit.todayDone ? 'text-muted' : 'text-ink',
                            )}
                          >
                            {habit.name}
                          </span>
                          <span className="block text-[11px] text-faint">
                            {habit.currentStreak} day streak · {habit.weeklyCount}/
                            {habit.weeklyTarget} this week
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                  <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-faint">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      Best streak {data.habitsOverview.bestStreak} days
                    </span>
                    <span>{data.habitsOverview.weeklyConsistency}% weekly</span>
                  </div>
                </CardContent>
                <DashboardFox
                  completedCount={data.completedToday + data.habitsOverview.completedToday}
                  completedHabits={data.habitsOverview.completedToday}
                  activeHabits={data.habitsOverview.activeCount}
                  openTasks={data.tasks.today.filter((task) => task.status !== 'COMPLETED').length}
                  taskCount={data.tasks.today.length}
                />
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle>Money this month</CardTitle>
                    <p className="mt-1 text-sm text-muted">
                      {formatDate(data.finance.range.from)} →{' '}
                      {formatDate(data.finance.range.to)}
                    </p>
                  </div>
                  <SectionLink to="/finance">Open</SectionLink>
                </CardHeader>
                <CardContent className="pt-3">
                  <p
                    className={cn(
                      'text-2xl font-semibold tracking-tight',
                      data.finance.balanceCents >= 0 ? 'text-ink' : 'text-danger',
                    )}
                  >
                    {formatCurrency(data.finance.balanceCents / 100, currency)}
                  </p>
                  <p className="mt-0.5 text-xs text-faint">Balance so far</p>
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
                    <div>
                      <p className="text-[11px] text-faint">Income</p>
                      <p className="font-medium text-positive">
                        {formatCurrency(data.finance.incomeCents / 100, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-faint">Expenses</p>
                      <p className="font-medium text-danger">
                        {formatCurrency(data.finance.expenseCents / 100, currency)}
                      </p>
                    </div>
                  </div>
                  {data.finance.savingsTargetCents > 0 ? (
                    <div className="mt-3 border-t border-line pt-3">
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                          Savings
                        </span>
                        <span>
                          {formatCurrency(
                            data.finance.savingsSavedCents / 100,
                            currency,
                          )}{' '}
                          /{' '}
                          {formatCurrency(
                            data.finance.savingsTargetCents / 100,
                            currency,
                          )}
                        </span>
                      </div>
                      <ProgressBar
                        value={
                          (data.finance.savingsSavedCents /
                            data.finance.savingsTargetCents) *
                          100
                        }
                        tone="info"
                        className="mt-1.5"
                        size="sm"
                      />
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </div>
          </div>

          <div className={cn('grid lg:grid-cols-3', densityClasses.grid)}>
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Next seven days</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    Deadlines from every module.
                  </p>
                </div>
                <SectionLink to="/calendar">Calendar</SectionLink>
              </CardHeader>
              <CardContent className="pt-2">
                {data.deadlines.length === 0 ? (
                  <EmptyState
                    icon={CalendarDays}
                    title="No deadlines this week"
                    description="Tasks, project deadlines, goals, exams and milestones will appear here."
                    action={
                      <Link
                        to="/tasks"
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                      >
                        Plan a task
                      </Link>
                    }
                    className="py-8"
                  />
                ) : (
                  <ul className="divide-y divide-line">
                    {data.deadlines.map((entry) => {
                      const meta = CALENDAR_TYPES[entry.type] ?? CALENDAR_TYPES.milestone;
                      return (
                        <li
                          key={entry.id}
                          className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <span
                            className={cn(
                              'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                              DEADLINE_DOT[entry.type] ?? DEADLINE_DOT.milestone,
                            )}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">
                              {entry.title}
                            </p>
                            <p className="truncate text-[11px] text-faint">
                              {entry.context ? `${entry.context} · ` : ''}
                              {entry.detail ?? meta.label}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xs font-medium text-ink">
                              {formatDateShort(entry.date)}
                            </p>
                            <p className="text-[10px] text-faint">
                              {relativeDay(entry.date)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <CardTitle>Recent notes</CardTitle>
                <SectionLink to="/notes">Notes</SectionLink>
              </CardHeader>
              <CardContent className="pt-2">
                {data.notes.recent.length === 0 ? (
                  <EmptyState
                    icon={StickyNote}
                    title="No notes yet"
                    description="Keep an idea close by creating a note."
                    action={
                      <Link
                        to="/notes"
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                      >
                        Write a note
                      </Link>
                    }
                    className="py-8"
                  />
                ) : (
                  <ul className="divide-y divide-line">
                    {data.notes.recent.map((note) => (
                      <li key={note.id} className="py-2.5 first:pt-0 last:pb-0">
                        <Link
                          to="/notes"
                          className="group flex items-start gap-2"
                        >
                          <StickyNote
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink group-hover:text-accent">
                              {note.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">
                              {note.content || 'Empty note'}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-3 border-t border-line pt-3 text-[11px] text-faint">
                  {data.notes.count} note{data.notes.count === 1 ? '' : 's'} stored
                  locally.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className={cn('grid lg:grid-cols-2', densityClasses.grid)}>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Active projects</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    {data.projectCount} active project
                    {data.projectCount === 1 ? '' : 's'}.
                  </p>
                </div>
                <SectionLink to="/projects">Open</SectionLink>
              </CardHeader>
              <CardContent className="pt-2">
                {data.projects.length === 0 ? (
                  <EmptyState
                    icon={FolderKanban}
                    title="No active projects"
                    description="Start a project to track progress and milestones."
                    action={
                      <Link
                        to="/projects"
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                      >
                        Start a project
                      </Link>
                    }
                    className="py-8"
                  />
                ) : (
                  <ul className="space-y-3.5">
                    {data.projects.map((project) => (
                      <li key={project.id}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <Link
                            to="/projects"
                            className="min-w-0 truncate font-medium text-ink hover:text-accent"
                          >
                            {project.name}
                          </Link>
                          <span className="shrink-0 text-xs text-muted">
                            {project.progress}%
                          </span>
                        </div>
                        <ProgressBar
                          value={project.progress}
                          className="mt-1.5"
                          size="sm"
                        />
                        <div className="mt-1 flex items-center justify-between text-[11px] text-faint">
                          <span>
                            {project.completedMilestoneCount}/
                            {project.milestoneCount} milestones
                          </span>
                          <span>
                            {project.deadline
                              ? `Due ${formatDateShort(project.deadline)}`
                              : 'No deadline'}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Active goals</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    {data.goalCount} active goal{data.goalCount === 1 ? '' : 's'}.
                  </p>
                </div>
                <SectionLink to="/goals">Open</SectionLink>
              </CardHeader>
              <CardContent className="pt-2">
                {data.goals.length === 0 ? (
                  <EmptyState
                    icon={Target}
                    title="No active goals"
                    description="Set a goal and update progress as you move forward."
                    action={
                      <Link
                        to="/goals"
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                      >
                        Create a goal
                      </Link>
                    }
                    className="py-8"
                  />
                ) : (
                  <ul className="space-y-3.5">
                    {data.goals.map((goal) => (
                      <li key={goal.id}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <Link
                            to="/goals"
                            className="min-w-0 truncate font-medium text-ink hover:text-accent"
                          >
                            {goal.title}
                          </Link>
                          <span className="shrink-0 text-xs text-muted">
                            {goal.progress}%
                          </span>
                        </div>
                        <ProgressBar
                          value={goal.progress}
                          tone={goal.progress >= 100 ? 'positive' : 'accent'}
                          className="mt-1.5"
                          size="sm"
                        />
                        <div className="mt-1 flex items-center justify-between text-[11px] text-faint">
                          <span>
                            {goal.completedMilestoneCount}/{goal.milestoneCount}{' '}
                            milestones
                          </span>
                          <span>
                            {goal.targetDate
                              ? `Target ${formatDateShort(goal.targetDate)}`
                              : 'No target date'}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-card border border-line bg-surface-raised px-4 py-3 text-[11px] text-faint">
            <span className="inline-flex items-center gap-1.5">
              <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {data.tasks.overdueCount} overdue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {data.tasks.upcomingCount} upcoming
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              {data.study.subjectCount} subjects
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              All amounts in {currency}
            </span>
            <span className="sm:ml-auto">Everything stored locally.</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
