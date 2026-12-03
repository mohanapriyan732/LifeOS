import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  Archive,
  ArchiveRestore,
  Check,
  Flame,
  Pencil,
  Plus,
  Repeat2,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { HABIT_FREQUENCIES, optionFor } from '../lib/labels.js';
import { formatDate } from '../lib/dates.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardContent } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { FormField, Input, Select } from '../components/ui/Field.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Textarea } from '../components/ui/Textarea.jsx';

const EMPTY_FORM = {
  name: '',
  description: '',
  frequency: 'DAILY',
  weeklyTarget: '7',
  color: '#0f766e',
};

function HabitForm({ open, habit, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      habit
        ? {
            name: habit.name,
            description: habit.description ?? '',
            frequency: habit.frequency,
            weeklyTarget: String(habit.weeklyTarget),
            color: habit.color,
          }
        : EMPTY_FORM,
    );
  }, [open, habit]);

  function update(field, value) {
    setForm((current) => {
      if (field === 'frequency') {
        const weeklyTarget =
          value === 'DAILY' ? '7' : current.weeklyTarget === '7' ? '3' : current.weeklyTarget;
        return { ...current, frequency: value, weeklyTarget };
      }
      return { ...current, [field]: value };
    });
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      frequency: form.frequency,
      weeklyTarget: form.frequency === 'DAILY' ? 7 : Number(form.weeklyTarget),
      color: form.color,
    };

    try {
      await (habit
        ? api.patch(`/habits/${habit.id}`, payload)
        : api.post('/habits', payload));
      await onSaved();
      toast.success(habit ? 'Habit updated.' : 'Habit created.');
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields || {});
        toast.error(error.message);
        const first = error.fields
          ? Object.keys(error.fields).find((key) => document.getElementById(key))
          : null;
        if (first) {
          window.requestAnimationFrame(() => document.getElementById(first)?.focus());
        }
      } else {
        toast.error('Could not save the habit.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={habit ? 'Edit habit' : 'New habit'}
      description="Small, repeatable actions. Tick them off day by day."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="habit-form" loading={saving}>
            {habit ? 'Save changes' : 'Create habit'}
          </Button>
        </>
      }
    >
      <form id="habit-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Habit" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            invalid={Boolean(errors.name)}
            maxLength={120}
            required
            autoFocus
            placeholder="e.g. Read for 20 minutes"
          />
        </FormField>

        <FormField label="Description" htmlFor="description" error={errors.description}>
          <Textarea
            id="description"
            rows={2}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            invalid={Boolean(errors.description)}
            placeholder="Optional cue or reason"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Frequency" htmlFor="frequency" error={errors.frequency}>
            <Select
              id="frequency"
              value={form.frequency}
              onChange={(event) => update('frequency', event.target.value)}
            >
              {HABIT_FREQUENCIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>

          {form.frequency === 'WEEKLY' ? (
            <FormField
              label="Completions per week"
              htmlFor="weeklyTarget"
              error={errors.weeklyTarget}
              hint="Between 1 and 7."
            >
              <Select
                id="weeklyTarget"
                value={form.weeklyTarget}
                onChange={(event) => update('weeklyTarget', event.target.value)}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((value) => (
                  <option key={value} value={String(value)}>
                    {value} {value === 1 ? 'day' : 'days'}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : (
            <div className="rounded-control border border-line bg-surface-muted/45 px-3 py-2.5 text-xs leading-5 text-muted">
              Daily habits count every day, so the weekly target is seven of seven.
            </div>
          )}

          <FormField
            label="Colour"
            htmlFor="color"
            error={errors.color}
            className="sm:col-span-2"
          >
            <div className="flex items-center gap-2">
              <input
                id="color"
                type="color"
                value={form.color}
                onChange={(event) => update('color', event.target.value)}
                className="h-10 w-12 cursor-pointer rounded-control border border-line bg-surface p-1"
              />
              <Input
                value={form.color}
                onChange={(event) => update('color', event.target.value)}
                invalid={Boolean(errors.color)}
                className="max-w-40 font-mono text-xs"
                maxLength={7}
                aria-label="Colour hex value"
              />
            </div>
          </FormField>
        </div>
      </form>
    </Modal>
  );
}

export default function HabitsPage() {
  const toast = useToast();
  const [scope, setScope] = useState('active');
  const [editor, setEditor] = useState({ open: false, habit: null });
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyKey, setBusyKey] = useState(null);

  const habits = useApi('/habits?includeArchived=true');
  const summary = useApi('/habits/summary');

  const all = habits.data ?? [];
  const active = all.filter((habit) => !habit.archived);
  const archived = all.filter((habit) => habit.archived);
  const list = scope === 'active' ? active : all;

  const counts = useMemo(
    () => ({ active: active.length, all: all.length, archived: archived.length }),
    [active.length, all.length, archived.length],
  );

  async function refreshAll() {
    await Promise.all([habits.refetch(), summary.refetch()]);
  }

  async function toggleDay(habit, date) {
    const key = `${habit.id}:${date}`;
    setBusyKey(key);
    try {
      await api.post(`/habits/${habit.id}/toggle`, { date });
      await refreshAll();
    } catch (error) {
      toast.error(error.message || 'Could not update the habit.');
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleArchive(habit) {
    try {
      await api.patch(`/habits/${habit.id}`, { archived: !habit.archived });
      await refreshAll();
      toast.success(habit.archived ? 'Habit restored.' : 'Habit archived.');
    } catch (error) {
      toast.error(error.message || 'Could not update the habit.');
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/habits/${pendingDelete.id}`);
      toast.success('Habit deleted.');
      setPendingDelete(null);
      await refreshAll();
    } catch (error) {
      toast.error(error.message || 'Could not delete the habit.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Grow"
        title="Habits"
        description="Build consistency with an honest daily record and streaks that reflect real completions."
        actions={
          <Button onClick={() => setEditor({ open: true, habit: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New habit
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Repeat2} label="Active habits" value={summary.data?.activeCount ?? '—'} tone="accent" />
        <StatCard
          icon={Check}
          label="Done today"
          value={summary.data ? `${summary.data.completedToday}/${summary.data.activeCount}` : '—'}
          hint={`${summary.data?.completionRate ?? 0}% complete`}
          tone="positive"
        />
        <StatCard
          icon={Flame}
          label="Weekly consistency"
          value={`${summary.data?.weeklyConsistency ?? 0}%`}
          hint="Across active habits"
          tone="warning"
        />
        <StatCard
          icon={Flame}
          label="Best current streak"
          value={`${summary.data?.bestStreak ?? 0} days`}
          tone="info"
        />
      </div>

      <SegmentedControl
        options={[
          { value: 'active', label: 'Active', count: counts.active },
          { value: 'all', label: 'All', count: counts.all },
        ]}
        value={scope}
        onChange={setScope}
        label="Filter habits"
      />

      {habits.loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-52" />
          ))}
        </div>
      ) : habits.error ? (
        <Card>
          <ErrorState
            title="Could not load habits"
            description={habits.error.message}
            onRetry={habits.refetch}
          />
        </Card>
      ) : list.length === 0 ? (
        <Card>
          <EmptyState
            icon={Repeat2}
            title={all.length === 0 ? 'No habits yet' : 'No habits in this view'}
            description={
              all.length === 0
                ? 'Create a habit and start marking off the days you follow through.'
                : 'Switch to All to see archived habits.'
            }
            action={
              <Button onClick={() => setEditor({ open: true, habit: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New habit
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((habit) => {
            const frequency = optionFor(HABIT_FREQUENCIES, habit.frequency);
            return (
              <Card key={habit.id} className={habit.archived ? 'opacity-70' : undefined}>
                <CardContent>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: habit.color }}
                          aria-hidden="true"
                        />
                        <p className="truncate text-base font-semibold tracking-tight text-ink">
                          {habit.name}
                        </p>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge variant={frequency.tone}>{frequency.label}</Badge>
                        {habit.archived ? <Badge variant="neutral">Archived</Badge> : null}
                        <span className="text-[11px] text-faint">
                          {habit.currentStreak} day streak
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2"
                        onClick={() => setEditor({ open: true, habit })}
                        aria-label={`Edit ${habit.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2"
                        onClick={() => toggleArchive(habit)}
                        aria-label={habit.archived ? `Restore ${habit.name}` : `Archive ${habit.name}`}
                      >
                        {habit.archived ? (
                          <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2 hover:text-danger"
                        onClick={() => setPendingDelete(habit)}
                        aria-label={`Delete ${habit.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {habit.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
                      {habit.description}
                    </p>
                  ) : null}

                  <div className="mt-4 flex items-center justify-between gap-2">
                    {habit.last7.map((day) => {
                      const isFuture = day.date > (summary.data?.today ?? day.date);
                      const busy = busyKey === `${habit.id}:${day.date}`;
                      return (
                        <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleDay(habit, day.date)}
                            disabled={isFuture || busy || habit.archived}
                            aria-pressed={day.done}
                            aria-label={`${day.done ? 'Unmark' : 'Mark'} ${habit.name} on ${formatDate(day.date)}`}
                            className="grid h-8 w-8 place-items-center rounded-full border text-white transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                            style={{
                              backgroundColor: day.done ? habit.color : 'transparent',
                              borderColor: day.done ? habit.color : 'var(--app-line-strong)',
                              color: day.done ? '#fff' : 'var(--app-faint)',
                            }}
                          >
                            {day.done ? (
                              <Check className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <span className="text-[10px] font-medium">
                                {dayjs(day.date).format('D')}
                              </span>
                            )}
                          </button>
                          <span className="text-[10px] uppercase text-faint">
                            {dayjs(day.date).format('dd').charAt(0)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>This week</span>
                      <span className="text-ink">
                        {habit.weeklyCount}/{habit.weeklyTarget}
                        {habit.frequency === 'DAILY' ? ' days' : ' completions'}
                      </span>
                    </div>
                    <ProgressBar
                      value={habit.weekProgress}
                      tone={habit.weekProgress >= 100 ? 'positive' : 'accent'}
                      className="mt-1.5"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() => toggleDay(habit, summary.data?.today)}
                      disabled={habit.archived || !summary.data?.today}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {habit.todayDone ? 'Undo today' : 'Mark today'}
                    </button>
                    <span className="text-[11px] text-faint">
                      {habit.completionCount} total completions
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <HabitForm
        open={editor.open}
        habit={editor.habit}
        onClose={() => setEditor({ open: false, habit: null })}
        onSaved={refreshAll}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this habit?"
        description={
          pendingDelete
            ? `"${pendingDelete.name}" and its completion history will be permanently removed. Archive it instead if you may return to it.`
            : ''
        }
      />
    </div>
  );
}
