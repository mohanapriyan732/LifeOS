import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useDebounced } from '../hooks/useDebounced.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  optionFor,
  statusTone,
} from '../lib/labels.js';
import { formatDate, isPast, relativeDay, todayIso } from '../lib/dates.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { FormField, Input, Select } from '../components/ui/Field.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Textarea } from '../components/ui/Textarea.jsx';

const VIEWS = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
];

const EMPTY_FORM = {
  title: '',
  description: '',
  dueDate: '',
  priority: 'MEDIUM',
  status: 'TODO',
  categoryId: '',
  projectId: '',
};

function TaskForm({ open, task, categories, projects, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      task
        ? {
            title: task.title,
            description: task.description ?? '',
            dueDate: task.dueDate ?? '',
            priority: task.priority,
            status: task.status,
            categoryId: task.category?.id ?? '',
            projectId: task.project?.id ?? '',
          }
        : { ...EMPTY_FORM, dueDate: todayIso() },
    );
  }, [open, task]);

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
      dueDate: form.dueDate || null,
      priority: form.priority,
      status: form.status,
      categoryId: form.categoryId || null,
      projectId: form.projectId || null,
    };

    try {
      const saved = task
        ? await api.patch(`/tasks/${task.id}`, payload)
        : await api.post('/tasks', payload);
      await onSaved(saved);
      toast.success(task ? 'Task updated.' : 'Task created.');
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
        toast.error('Could not save the task.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      description={
        task
          ? 'Update the details and save your changes.'
          : 'Capture something you need to do. Only the title is required.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            {task ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Title" htmlFor="title" error={errors.title}>
          <Input
            id="title"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            invalid={Boolean(errors.title)}
            maxLength={200}
            required
            autoFocus
          />
        </FormField>

        <FormField label="Notes" htmlFor="description" error={errors.description}>
          <Textarea
            id="description"
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            invalid={Boolean(errors.description)}
            rows={3}
            placeholder="Optional context or next step"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Due date" htmlFor="dueDate" error={errors.dueDate}>
            <Input
              id="dueDate"
              type="date"
              value={form.dueDate}
              onChange={(event) => update('dueDate', event.target.value)}
              invalid={Boolean(errors.dueDate)}
            />
          </FormField>

          <FormField label="Priority" htmlFor="priority" error={errors.priority}>
            <Select
              id="priority"
              value={form.priority}
              onChange={(event) => update('priority', event.target.value)}
            >
              {TASK_PRIORITIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Status" htmlFor="status" error={errors.status}>
            <Select
              id="status"
              value={form.status}
              onChange={(event) => update('status', event.target.value)}
            >
              {TASK_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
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

          <FormField
            label="Project"
            htmlFor="projectId"
            error={errors.projectId}
            className="sm:col-span-2"
          >
            <Select
              id="projectId"
              value={form.projectId}
              onChange={(event) => update('projectId', event.target.value)}
            >
              <option value="">No project</option>
              {(projects.data ?? []).map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </form>
    </Modal>
  );
}

function TaskRow({ task, busying, onToggle, onEdit, onDelete }) {
  const completed = task.status === 'COMPLETED';
  const priority = optionFor(TASK_PRIORITIES, task.priority);
  const status = optionFor(TASK_STATUSES, task.status);
  const overdue = !completed && isPast(task.dueDate);
  const due = relativeDay(task.dueDate);

  return (
    <li className="group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-surface-muted/45 sm:px-5">
      <input
        type="checkbox"
        checked={completed}
        disabled={busying}
        onChange={() => onToggle(task)}
        aria-label={
          completed ? `Mark "${task.title}" as not completed` : `Complete "${task.title}"`
        }
        className="mt-1 h-4 w-4 shrink-0 accent-[var(--app-accent)]"
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p
            className={
              completed
                ? 'text-sm font-medium text-muted line-through'
                : 'text-sm font-medium text-ink'
            }
          >
            {task.title}
          </p>
          <Badge variant={priority.tone}>{priority.label}</Badge>
          {task.status === 'IN_PROGRESS' ? (
            <Badge variant={status.tone}>In progress</Badge>
          ) : null}
        </div>

        {task.description ? (
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
            {task.description}
          </p>
        ) : null}

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
          <span
            className={
              overdue ? 'inline-flex items-center gap-1 font-medium text-danger' : 'inline-flex items-center gap-1'
            }
          >
            <CalendarClock className="h-3 w-3" aria-hidden="true" />
            {task.dueDate ? `${formatDate(task.dueDate)}${due ? ` · ${due}` : ''}` : 'No due date'}
          </span>
          {task.category ? (
            <span className="inline-flex items-center gap-1">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: task.category.color }}
                aria-hidden="true"
              />
              {task.category.name}
            </span>
          ) : null}
          {task.project ? <span>{task.project.name}</span> : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEdit(task)}
          className="px-2"
          aria-label={`Edit ${task.title}`}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(task)}
          className="px-2 text-muted hover:text-danger"
          aria-label={`Delete ${task.title}`}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

export default function TasksPage() {
  const toast = useToast();
  const [view, setView] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [editor, setEditor] = useState({ open: false, task: null });
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const query = new URLSearchParams({ view });
  if (debouncedSearch.trim()) query.set('search', debouncedSearch.trim());

  const tasks = useApi(`/tasks?${query.toString()}`);
  const summary = useApi('/tasks/summary');
  const categories = useApi('/categories?type=TASK');
  const projects = useApi('/projects');

  const viewOptions = useMemo(
    () =>
      VIEWS.map((option) => {
        const count =
          summary.data && option.value !== 'all'
            ? summary.data[option.value]
            : undefined;
        return { ...option, count };
      }),
    [summary.data],
  );

  async function refreshAll() {
    await Promise.all([tasks.refetch(), summary.refetch()]);
  }

  async function toggleTask(task) {
    setBusyId(task.id);
    try {
      await api.patch(`/tasks/${task.id}`, {
        status: task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED',
      });
      await refreshAll();
    } catch (error) {
      toast.error(error.message || 'Could not update the task.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${pendingDelete.id}`);
      toast.success('Task deleted.');
      setPendingDelete(null);
      await refreshAll();
    } catch (error) {
      toast.error(error.message || 'Could not delete the task.');
    } finally {
      setDeleting(false);
    }
  }

  const list = tasks.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Plan"
        title="Tasks"
        description="Capture what matters, choose a due date and finish the day with a clear list."
        actions={
          <Button onClick={() => setEditor({ open: true, task: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New task
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={ListChecks}
          label="Due today"
          value={summary.data?.today ?? '—'}
          hint="Still open"
          tone="info"
        />
        <StatCard
          icon={CircleAlert}
          label="Overdue"
          value={summary.data?.overdue ?? '—'}
          hint="Needs attention"
          tone="danger"
        />
        <StatCard
          icon={CalendarClock}
          label="Upcoming"
          value={summary.data?.upcoming ?? '—'}
          hint="Scheduled ahead"
          tone="warning"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={summary.data?.completed ?? '—'}
          hint="All time"
          tone="positive"
        />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl
          options={viewOptions}
          value={view}
          onChange={setView}
          label="Filter tasks"
        />
        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
            className="pl-9"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {tasks.loading ? (
          <div className="space-y-3 p-5" aria-label="Loading tasks" role="status">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-14" />
            ))}
          </div>
        ) : tasks.error ? (
          <ErrorState
            title="Could not load tasks"
            description={tasks.error.message}
            onRetry={tasks.refetch}
          />
        ) : list.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title={
              debouncedSearch || view !== 'all' ? 'No tasks match this view' : 'No tasks yet'
            }
            description={
              debouncedSearch || view !== 'all'
                ? 'Try another filter or clear your search.'
                : 'Create your first task and it will appear here, backed by your local database.'
            }
            action={
              <Button onClick={() => setEditor({ open: true, task: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New task
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                busying={busyId === task.id}
                onToggle={toggleTask}
                onEdit={(selected) => setEditor({ open: true, task: selected })}
                onDelete={setPendingDelete}
              />
            ))}
          </ul>
        )}
      </div>

      <TaskForm
        open={editor.open}
        task={editor.task}
        categories={categories}
        projects={projects}
        onClose={() => setEditor({ open: false, task: null })}
        onSaved={refreshAll}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this task?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" will be permanently removed. This cannot be undone.`
            : ''
        }
      />
    </div>
  );
}
