import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useDebounced } from '../hooks/useDebounced.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  PROJECT_STATUSES,
  TASK_PRIORITIES,
  optionFor,
} from '../lib/labels.js';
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
  name: '',
  description: '',
  notes: '',
  startDate: '',
  deadline: '',
  status: 'ACTIVE',
  priority: 'MEDIUM',
  progress: '0',
  categoryId: '',
};

function ProjectForm({ open, project, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      project
        ? {
            name: project.name,
            description: project.description ?? '',
            notes: project.notes ?? '',
            startDate: project.startDate ?? '',
            deadline: project.deadline ?? '',
            status: project.status,
            priority: project.priority,
            progress: String(project.progress ?? 0),
            categoryId: project.category?.id ?? '',
          }
        : { ...EMPTY_FORM, startDate: todayIso() },
    );
  }, [open, project]);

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
      name: form.name.trim(),
      description: form.description.trim() || null,
      notes: form.notes.trim() || null,
      startDate: form.startDate || null,
      deadline: form.deadline || null,
      status: form.status,
      priority: form.priority,
      progress: Number(form.progress) || 0,
      categoryId: form.categoryId || null,
    };

    try {
      await (project
        ? api.patch(`/projects/${project.id}`, payload)
        : api.post('/projects', payload));
      await onSaved();
      toast.success(project ? 'Project updated.' : 'Project created.');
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
        toast.error('Could not save the project.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Edit project' : 'New project'}
      description="Keep the outcome, the timeline and the next milestone in one place."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={saving}>
            {project ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Project name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            invalid={Boolean(errors.name)}
            maxLength={160}
            required
            autoFocus
          />
        </FormField>

        <FormField label="Summary" htmlFor="description" error={errors.description}>
          <Textarea
            id="description"
            rows={2}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            invalid={Boolean(errors.description)}
            placeholder="What is this project trying to achieve?"
          />
        </FormField>

        <FormField label="Working notes" htmlFor="notes" error={errors.notes}>
          <Textarea
            id="notes"
            rows={3}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            invalid={Boolean(errors.notes)}
            placeholder="Optional details, links or decisions"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Start date" htmlFor="startDate" error={errors.startDate}>
            <Input
              id="startDate"
              type="date"
              value={form.startDate}
              onChange={(event) => update('startDate', event.target.value)}
              invalid={Boolean(errors.startDate)}
            />
          </FormField>

          <FormField label="Deadline" htmlFor="deadline" error={errors.deadline}>
            <Input
              id="deadline"
              type="date"
              value={form.deadline}
              onChange={(event) => update('deadline', event.target.value)}
              invalid={Boolean(errors.deadline)}
            />
          </FormField>

          <FormField label="Status" htmlFor="status" error={errors.status}>
            <Select
              id="status"
              value={form.status}
              onChange={(event) => update('status', event.target.value)}
            >
              {PROJECT_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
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

          <FormField
            label="Progress"
            htmlFor="progress"
            error={errors.progress}
            hint="Set this manually from 0 to 100."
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

function MilestoneEditor({ project, onChanged }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function add(event) {
    event.preventDefault();
    if (!title.trim()) return;
    setAdding(true);
    try {
      await api.post('/milestones', {
        title: title.trim(),
        dueDate: dueDate || null,
        projectId: project.id,
      });
      setTitle('');
      setDueDate('');
      await onChanged();
      toast.success('Milestone added.');
    } catch (error) {
      toast.error(error.message || 'Could not add the milestone.');
    } finally {
      setAdding(false);
    }
  }

  async function toggle(milestone) {
    setBusyId(milestone.id);
    try {
      await api.patch(`/milestones/${milestone.id}`, {
        isCompleted: !milestone.isCompleted,
      });
      await onChanged();
    } catch (error) {
      toast.error(error.message || 'Could not update the milestone.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmRemove() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/milestones/${pendingDelete.id}`);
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
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">Milestones</h3>
        <span className="text-xs text-faint">
          {project.completedMilestoneCount}/{project.milestoneCount} complete
        </span>
      </div>

      {project.milestones.length === 0 ? (
        <p className="rounded-control border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
          Break the project into checkpoints. Add the first milestone below.
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-control border border-line">
          {project.milestones.map((milestone) => (
            <li key={milestone.id} className="group flex items-center gap-2.5 px-3 py-2.5">
              <input
                type="checkbox"
                checked={milestone.isCompleted}
                disabled={busyId === milestone.id}
                onChange={() => toggle(milestone)}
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

      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Next milestone"
          aria-label="New milestone title"
          maxLength={200}
        />
        <Input
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          aria-label="Milestone due date"
          className="sm:w-40"
        />
        <Button type="submit" variant="secondary" loading={adding} disabled={!title.trim()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
      </form>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmRemove}
        loading={deleting}
        title="Delete this milestone?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" will be permanently removed from this project.`
            : ''
        }
      />
    </div>
  );
}

function ProjectDialog({ projectId, onClose, onChanged }) {
  const detail = useApi(projectId ? `/projects/${projectId}` : '/projects', {
    enabled: Boolean(projectId),
  });

  const project = detail.data;

  return (
    <Modal
      open={Boolean(projectId)}
      onClose={onClose}
      title={project?.name ?? 'Project details'}
      description={project?.description || 'Milestones and linked tasks for this project.'}
      size="lg"
    >
      {detail.loading ? (
        <div className="space-y-3" role="status" aria-label="Loading project">
          <Skeleton className="h-20" />
          <Skeleton className="h-32" />
        </div>
      ) : detail.error ? (
        <ErrorState
          title="Could not load this project"
          description={detail.error.message}
          onRetry={detail.refetch}
        />
      ) : project ? (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">Progress</p>
              <p className="mt-0.5 text-lg font-semibold text-ink">{project.progress}%</p>
              <ProgressBar value={project.progress} className="mt-2" size="sm" />
            </div>
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">Deadline</p>
              <p className="mt-0.5 text-sm font-medium text-ink">
                {formatDate(project.deadline, 'No deadline')}
              </p>
              {isPast(project.deadline) && project.status !== 'COMPLETED' ? (
                <Badge variant="danger" className="mt-2">
                  Overdue
                </Badge>
              ) : null}
            </div>
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">Linked tasks</p>
              <p className="mt-0.5 text-lg font-semibold text-ink">{project.taskCount}</p>
              <p className="mt-0.5 text-[11px] text-faint">Across this project</p>
            </div>
          </div>

          {project.notes ? (
            <div>
              <h3 className="text-sm font-semibold text-ink">Notes</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted">
                {project.notes}
              </p>
            </div>
          ) : null}

          <MilestoneEditor
            project={project}
            onChanged={async () => {
              await detail.refetch();
              await onChanged();
            }}
          />

          <div>
            <h3 className="text-sm font-semibold text-ink">Tasks</h3>
            {project.tasks.length === 0 ? (
              <p className="mt-2 text-xs text-muted">
                No tasks are linked to this project yet. Link one from the Tasks page.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-line rounded-control border border-line">
                {project.tasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-2 px-3 py-2.5">
                    <span
                      className={
                        task.status === 'COMPLETED'
                          ? 'h-2 w-2 rounded-full bg-positive'
                          : 'h-2 w-2 rounded-full bg-line-strong'
                      }
                      aria-hidden="true"
                    />
                    <span
                      className={
                        task.status === 'COMPLETED'
                          ? 'min-w-0 flex-1 truncate text-sm text-muted line-through'
                          : 'min-w-0 flex-1 truncate text-sm text-ink'
                      }
                    >
                      {task.title}
                    </span>
                    <span className="text-[11px] text-faint">
                      {formatDate(task.dueDate, 'No date')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex justify-end border-t border-line pt-4">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export default function ProjectsPage() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [editor, setEditor] = useState({ open: false, project: null });
  const [detailId, setDetailId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const projects = useApi('/projects');
  const categories = useApi('/categories?type=PROJECT');
  const list = projects.data ?? [];

  const counts = useMemo(() => {
    const result = { all: list.length };
    for (const option of PROJECT_STATUSES) {
      result[option.value] = list.filter((item) => item.status === option.value).length;
    }
    return result;
  }, [list]);

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return list.filter((project) => {
      if (status !== 'all' && project.status !== status) return false;
      if (!term) return true;
      return (
        project.name.toLowerCase().includes(term) ||
        (project.description ?? '').toLowerCase().includes(term)
      );
    });
  }, [list, status, debouncedSearch]);

  const activeCount = counts.ACTIVE ?? 0;
  const completedCount = counts.COMPLETED ?? 0;
  const averageProgress =
    list.length > 0
      ? Math.round(list.reduce((sum, project) => sum + project.progress, 0) / list.length)
      : 0;

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/projects/${pendingDelete.id}`);
      toast.success('Project deleted.');
      setPendingDelete(null);
      await projects.refetch();
    } catch (error) {
      toast.error(error.message || 'Could not delete the project.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Plan"
        title="Projects"
        description="Move bigger outcomes forward with a timeline, a progress signal and clear milestones."
        actions={
          <Button onClick={() => setEditor({ open: true, project: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New project
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={FolderKanban} label="Active projects" value={activeCount} tone="accent" />
        <StatCard icon={CheckCircle2} label="Completed" value={completedCount} tone="positive" />
        <StatCard icon={Target} label="Average progress" value={`${averageProgress}%`} tone="info" />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl
          options={[
            { value: 'all', label: 'All', count: counts.all },
            ...PROJECT_STATUSES.map((option) => ({
              ...option,
              count: counts[option.value] ?? 0,
            })),
          ]}
          value={status}
          onChange={setStatus}
          label="Filter projects by status"
        />
        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            className="pl-9"
          />
        </div>
      </div>

      {projects.loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-48" />
          ))}
        </div>
      ) : projects.error ? (
        <Card>
          <ErrorState
            title="Could not load projects"
            description={projects.error.message}
            onRetry={projects.refetch}
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderKanban}
            title={list.length === 0 ? 'No projects yet' : 'No projects match this view'}
            description={
              list.length === 0
                ? 'Create a project to group tasks, track progress and break the work into milestones.'
                : 'Try a different status or clear the search.'
            }
            action={
              <Button onClick={() => setEditor({ open: true, project: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New project
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((project) => {
            const projectStatus = optionFor(PROJECT_STATUSES, project.status);
            const priority = optionFor(TASK_PRIORITIES, project.priority);
            const overdue = isPast(project.deadline) && project.status !== 'COMPLETED';
            return (
              <Card key={project.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailId(project.id)}
                        className="text-left text-base font-semibold tracking-tight text-ink hover:text-accent"
                      >
                        {project.name}
                      </button>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge variant={projectStatus.tone}>{projectStatus.label}</Badge>
                        <Badge variant={priority.tone}>{priority.label}</Badge>
                        {project.category ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-faint">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: project.category.color }}
                              aria-hidden="true"
                            />
                            {project.category.name}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2"
                        onClick={() => setEditor({ open: true, project })}
                        aria-label={`Edit ${project.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2 hover:text-danger"
                        onClick={() => setPendingDelete(project)}
                        aria-label={`Delete ${project.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {project.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
                      {project.description}
                    </p>
                  ) : null}

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>Progress</span>
                      <span className="font-medium text-ink">{project.progress}%</span>
                    </div>
                    <ProgressBar value={project.progress} className="mt-1.5" />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock
                        className={overdue ? 'h-3.5 w-3.5 text-danger' : 'h-3.5 w-3.5 text-faint'}
                        aria-hidden="true"
                      />
                      {formatDate(project.deadline, 'No deadline')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
                      {project.completedMilestoneCount}/{project.milestoneCount} milestones
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
                      {project.taskCount} tasks
                    </span>
                    {overdue ? <Badge variant="danger">Overdue</Badge> : null}
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                    <Button variant="secondary" size="sm" onClick={() => setDetailId(project.id)}>
                      View details
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditor({ open: true, project })}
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

      <ProjectForm
        open={editor.open}
        project={editor.project}
        categories={categories}
        onClose={() => setEditor({ open: false, project: null })}
        onSaved={projects.refetch}
      />

      <ProjectDialog
        projectId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={projects.refetch}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this project?"
        description={
          pendingDelete
            ? `"${pendingDelete.name}" will be removed, along with its milestones. Linked tasks will stay in your task list. This cannot be undone.`
            : ''
        }
      />
    </div>
  );
}
