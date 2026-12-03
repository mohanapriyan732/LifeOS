import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { api, ApiError } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useDebounced } from '../hooks/useDebounced.js';
import { useToast } from '../context/ToastContext.jsx';
import { GOAL_STATUSES, optionFor } from '../lib/labels.js';
import { formatDate, isPast, todayIso } from '../lib/dates.js';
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
  title: '',
  description: '',
  targetDate: '',
  status: 'ACTIVE',
  progress: '0',
  categoryId: '',
};

function GoalForm({ open, goal, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      goal
        ? {
            title: goal.title,
            description: goal.description ?? '',
            targetDate: goal.targetDate ?? '',
            status: goal.status,
            progress: String(goal.progress ?? 0),
            categoryId: goal.category?.id ?? '',
          }
        : EMPTY_FORM,
    );
  }, [open, goal]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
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
      title: form.title.trim(),
      description: form.description.trim() || null,
      targetDate: form.targetDate || null,
      status: form.status,
      progress: Number(form.progress) || 0,
      categoryId: form.categoryId || null,
    };

    try {
      await (goal
        ? api.patch(`/goals/${goal.id}`, payload)
        : api.post('/goals', payload));
      await onSaved();
      toast.success(goal ? 'Goal updated.' : 'Goal created.');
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
        toast.error('Could not save the goal.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Edit goal' : 'New goal'}
      description="Set the outcome you want and keep the progress honest."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="goal-form" loading={saving}>
            {goal ? 'Save changes' : 'Create goal'}
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Goal" htmlFor="title" error={errors.title}>
          <Input
            id="title"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            invalid={Boolean(errors.title)}
            maxLength={160}
            required
            autoFocus
            placeholder="What do you want to achieve?"
          />
        </FormField>

        <FormField label="Why it matters" htmlFor="description" error={errors.description}>
          <Textarea
            id="description"
            rows={3}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            invalid={Boolean(errors.description)}
            placeholder="Optional context or motivation"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Target date" htmlFor="targetDate" error={errors.targetDate}>
            <Input
              id="targetDate"
              type="date"
              value={form.targetDate}
              onChange={(event) => update('targetDate', event.target.value)}
              invalid={Boolean(errors.targetDate)}
            />
          </FormField>

          <FormField label="Status" htmlFor="status" error={errors.status}>
            <Select
              id="status"
              value={form.status}
              onChange={(event) => update('status', event.target.value)}
            >
              {GOAL_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Progress"
            htmlFor="progress"
            error={errors.progress}
            hint="Manual progress from 0 to 100."
          >
            <Input
              id="progress"
              type="number"
              min="0"
              max="100"
              step="1"
              value={form.progress}
              onChange={(event) => update('progress', event.target.value)}
              invalid={Boolean(errors.progress)}
            />
          </FormField>

          <FormField label="Category" htmlFor="categoryId" error={errors.categoryId}>
            <Select
              id="categoryId"
              value={form.categoryId}
              onChange={(event) => update('categoryId', event.target.value)}
            >
              <option value="">No category</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </form>
    </Modal>
  );
}

function GoalDialog({ goalId, onClose, onChanged }) {
  const toast = useToast();
  const detail = useApi(goalId ? `/goals/${goalId}` : '/goals', {
    enabled: Boolean(goalId),
  });
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDate, setMilestoneDate] = useState('');
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const goal = detail.data;

  useEffect(() => {
    if (goal) setProgress(goal.progress);
  }, [goal]);

  async function saveProgress() {
    if (!goal) return;
    setSaving(true);
    try {
      await api.patch(`/goals/${goal.id}`, { progress: Number(progress) });
      await detail.refetch();
      await onChanged();
      toast.success('Goal progress updated.');
    } catch (error) {
      toast.error(error.message || 'Could not update progress.');
    } finally {
      setSaving(false);
    }
  }

  async function addMilestone(event) {
    event.preventDefault();
    if (!milestoneTitle.trim() || !goal) return;
    setAdding(true);
    try {
      await api.post('/milestones', {
        title: milestoneTitle.trim(),
        dueDate: milestoneDate || null,
        goalId: goal.id,
      });
      setMilestoneTitle('');
      setMilestoneDate('');
      await detail.refetch();
      await onChanged();
      toast.success('Milestone added.');
    } catch (error) {
      toast.error(error.message || 'Could not add the milestone.');
    } finally {
      setAdding(false);
    }
  }

  async function toggleMilestone(milestone) {
    setBusyId(milestone.id);
    try {
      await api.patch(`/milestones/${milestone.id}`, {
        isCompleted: !milestone.isCompleted,
      });
      await detail.refetch();
      await onChanged();
    } catch (error) {
      toast.error(error.message || 'Could not update the milestone.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmRemoveMilestone() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/milestones/${pendingDelete.id}`);
      await detail.refetch();
      await onChanged();
      toast.success('Milestone deleted.');
      setPendingDelete(null);
    } catch (error) {
      toast.error(error.message || 'Could not delete the milestone.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      open={Boolean(goalId)}
      onClose={onClose}
      title={goal?.title ?? 'Goal details'}
      description={goal?.description || 'Progress and milestones for this goal.'}
      size="lg"
    >
      {detail.loading ? (
        <div className="space-y-3" role="status" aria-label="Loading goal">
          <Skeleton className="h-20" />
          <Skeleton className="h-32" />
        </div>
      ) : detail.error ? (
        <ErrorState
          title="Could not load this goal"
          description={detail.error.message}
          onRetry={detail.refetch}
        />
      ) : goal ? (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">Current progress</p>
              <p className="mt-0.5 text-lg font-semibold text-ink">{goal.progress}%</p>
              <ProgressBar value={goal.progress} className="mt-2" size="sm" />
            </div>
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">Target date</p>
              <p className="mt-0.5 text-sm font-medium text-ink">
                {formatDate(goal.targetDate, 'No target date')}
              </p>
              {isPast(goal.targetDate) && goal.status === 'ACTIVE' ? (
                <Badge variant="danger" className="mt-2">
                  Past target
                </Badge>
              ) : (
                <Badge variant={optionFor(GOAL_STATUSES, goal.status).tone} className="mt-2">
                  {optionFor(GOAL_STATUSES, goal.status).label}
                </Badge>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">Update progress</h3>
              <span className="text-sm font-medium text-ink">{progress}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={progress}
              onChange={(event) => setProgress(Number(event.target.value))}
              className="mt-2 w-full accent-[var(--app-accent)]"
              aria-label="Goal progress"
            />
            <div className="mt-1 flex items-center justify-between">
              <span className="text-[11px] text-faint">Manual progress, saved when you choose.</span>
              <Button
                size="sm"
                variant="secondary"
                loading={saving}
                disabled={Number(progress) === goal.progress}
                onClick={saveProgress}
              >
                Save progress
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Milestones</h3>
              <span className="text-xs text-faint">
                {goal.completedMilestoneCount}/{goal.milestoneCount} complete
              </span>
            </div>

            {goal.milestones.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                Break this goal into smaller checkpoints.
              </p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-control border border-line">
                {goal.milestones.map((milestone) => (
                  <li key={milestone.id} className="group flex items-center gap-2.5 px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={milestone.isCompleted}
                      disabled={busyId === milestone.id}
                      onChange={() => toggleMilestone(milestone)}
                      aria-label={`Toggle milestone ${milestone.title}`}
                      className="h-4 w-4 accent-[var(--app-accent)]"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={
                          milestone.isCompleted
                            ? 'truncate text-sm text-muted line-through'
                            : 'truncate text-sm text-ink'
                        }
                      >
                        {milestone.title}
                      </p>
                      {milestone.dueDate ? (
                        <p className="text-[11px] text-faint">{formatDate(milestone.dueDate)}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(milestone)}
                      className="rounded p-1 text-faint opacity-100 transition-colors hover:text-danger sm:opacity-0 sm:group-hover:opacity-100"
                      aria-label={`Delete milestone ${milestone.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={addMilestone} className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={milestoneTitle}
                onChange={(event) => setMilestoneTitle(event.target.value)}
                placeholder="Next milestone"
                aria-label="New milestone title"
                maxLength={200}
              />
              <Input
                type="date"
                value={milestoneDate}
                onChange={(event) => setMilestoneDate(event.target.value)}
                aria-label="Milestone due date"
                className="sm:w-40"
              />
              <Button
                type="submit"
                variant="secondary"
                loading={adding}
                disabled={!milestoneTitle.trim()}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </form>
          </div>

          <div className="flex justify-end border-t border-line pt-4">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>

          <ConfirmDialog
            open={Boolean(pendingDelete)}
            onClose={() => setPendingDelete(null)}
            onConfirm={confirmRemoveMilestone}
            loading={deleting}
            title="Delete this milestone?"
            description={
              pendingDelete
                ? `"${pendingDelete.title}" will be permanently removed from this goal.`
                : ''
            }
          />
        </div>
      ) : null}
    </Modal>
  );
}

export default function GoalsPage() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [editor, setEditor] = useState({ open: false, goal: null });
  const [detailId, setDetailId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const goals = useApi('/goals');
  const categories = useApi('/categories?type=GOAL');
  const list = goals.data ?? [];

  const counts = useMemo(() => {
    const result = { all: list.length };
    for (const option of GOAL_STATUSES) {
      result[option.value] = list.filter((item) => item.status === option.value).length;
    }
    return result;
  }, [list]);

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return list.filter((goal) => {
      if (status !== 'all' && goal.status !== status) return false;
      if (!term) return true;
      return (
        goal.title.toLowerCase().includes(term) ||
        (goal.description ?? '').toLowerCase().includes(term)
      );
    });
  }, [list, status, debouncedSearch]);

  const averageProgress =
    list.length > 0
      ? Math.round(list.reduce((sum, goal) => sum + goal.progress, 0) / list.length)
      : 0;

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/goals/${pendingDelete.id}`);
      toast.success('Goal deleted.');
      setPendingDelete(null);
      await goals.refetch();
    } catch (error) {
      toast.error(error.message || 'Could not delete the goal.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Grow"
        title="Goals"
        description="Turn long-term intentions into measurable progress and concrete milestones."
        actions={
          <Button onClick={() => setEditor({ open: true, goal: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New goal
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          icon={Target}
          label="Active goals"
          value={counts.ACTIVE ?? 0}
          tone="accent"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={counts.COMPLETED ?? 0}
          tone="positive"
        />
        <StatCard
          icon={TrendingUp}
          label="Average progress"
          value={`${averageProgress}%`}
          tone="info"
        />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl
          options={[
            { value: 'all', label: 'All', count: counts.all },
            ...GOAL_STATUSES.map((option) => ({
              ...option,
              count: counts[option.value] ?? 0,
            })),
          ]}
          value={status}
          onChange={setStatus}
          label="Filter goals by status"
        />
        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search goals"
            aria-label="Search goals"
            className="pl-9"
          />
        </div>
      </div>

      {goals.loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-44" />
          ))}
        </div>
      ) : goals.error ? (
        <Card>
          <ErrorState
            title="Could not load goals"
            description={goals.error.message}
            onRetry={goals.refetch}
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title={list.length === 0 ? 'No goals yet' : 'No goals match this view'}
            description={
              list.length === 0
                ? 'Set a goal, add milestones and update progress as you move forward.'
                : 'Try a different status or clear the search.'
            }
            action={
              <Button onClick={() => setEditor({ open: true, goal: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New goal
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((goal) => {
            const goalStatus = optionFor(GOAL_STATUSES, goal.status);
            return (
              <Card key={goal.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailId(goal.id)}
                        className="text-left text-base font-semibold tracking-tight text-ink hover:text-accent"
                      >
                        {goal.title}
                      </button>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge variant={goalStatus.tone}>{goalStatus.label}</Badge>
                        {goal.category ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-faint">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: goal.category.color }}
                              aria-hidden="true"
                            />
                            {goal.category.name}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2"
                        onClick={() => setEditor({ open: true, goal })}
                        aria-label={`Edit ${goal.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2 hover:text-danger"
                        onClick={() => setPendingDelete(goal)}
                        aria-label={`Delete ${goal.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {goal.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
                      {goal.description}
                    </p>
                  ) : null}

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>Progress</span>
                      <span className="font-medium text-ink">{goal.progress}%</span>
                    </div>
                    <ProgressBar value={goal.progress} className="mt-1.5" />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span>{formatDate(goal.targetDate, 'No target date')}</span>
                    <span className="text-faint">
                      {goal.completedMilestoneCount}/{goal.milestoneCount} milestones
                    </span>
                    {isPast(goal.targetDate) && goal.status === 'ACTIVE' ? (
                      <Badge variant="danger">Past target</Badge>
                    ) : null}
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                    <Button variant="secondary" size="sm" onClick={() => setDetailId(goal.id)}>
                      View details
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditor({ open: true, goal })}
                    >
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <GoalForm
        open={editor.open}
        goal={editor.goal}
        categories={categories}
        onClose={() => setEditor({ open: false, goal: null })}
        onSaved={goals.refetch}
      />

      <GoalDialog
        goalId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={goals.refetch}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this goal?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" and its milestones will be permanently removed. This cannot be undone.`
            : ''
        }
      />
    </div>
  );
}
