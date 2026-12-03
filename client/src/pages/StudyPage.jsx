import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Clock3,
  Flame,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatDateShort, formatMinutes, todayIso } from '../lib/dates.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { FormField, Input, Select } from '../components/ui/Field.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Textarea } from '../components/ui/Textarea.jsx';

const EMPTY_SUBJECT = {
  name: '',
  description: '',
  color: '#0f766e',
  examDate: '',
  weeklyTargetMinutes: '',
};

const EMPTY_SESSION = {
  subjectId: '',
  topicId: '',
  studiedOn: todayIso(),
  durationMinutes: '30',
  notes: '',
};

function SubjectForm({ open, subject, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_SUBJECT);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      subject
        ? {
            name: subject.name,
            description: subject.description ?? '',
            color: subject.color,
            examDate: subject.examDate ?? '',
            weeklyTargetMinutes:
              subject.weeklyTargetMinutes === null ? '' : String(subject.weeklyTargetMinutes),
          }
        : EMPTY_SUBJECT,
    );
  }, [open, subject]);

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
      color: form.color,
      examDate: form.examDate || null,
      weeklyTargetMinutes:
        form.weeklyTargetMinutes === '' ? null : Number(form.weeklyTargetMinutes),
    };

    try {
      await (subject
        ? api.patch(`/study/subjects/${subject.id}`, payload)
        : api.post('/study/subjects', payload));
      await onSaved();
      toast.success(subject ? 'Subject updated.' : 'Subject created.');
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
        toast.error('Could not save the subject.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={subject ? 'Edit subject' : 'New subject'}
      description="Track study time against subjects and prepare topic by topic."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="subject-form" loading={saving}>
            {subject ? 'Save changes' : 'Create subject'}
          </Button>
        </>
      }
    >
      <form id="subject-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Subject" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            invalid={Boolean(errors.name)}
            maxLength={120}
            required
            autoFocus
            placeholder="e.g. Organic Chemistry"
          />
        </FormField>

        <FormField label="Description" htmlFor="description" error={errors.description}>
          <Textarea
            id="description"
            rows={2}
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            invalid={Boolean(errors.description)}
            placeholder="Optional scope or study approach"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Exam date" htmlFor="examDate" error={errors.examDate}>
            <Input
              id="examDate"
              type="date"
              value={form.examDate}
              onChange={(event) => update('examDate', event.target.value)}
              invalid={Boolean(errors.examDate)}
            />
          </FormField>

          <FormField
            label="Weekly target (minutes)"
            htmlFor="weeklyTargetMinutes"
            error={errors.weeklyTargetMinutes}
            hint="Optional. Shown as weekly progress."
          >
            <Input
              id="weeklyTargetMinutes"
              type="number"
              min="0"
              max="10080"
              step="5"
              value={form.weeklyTargetMinutes}
              onChange={(event) => update('weeklyTargetMinutes', event.target.value)}
              invalid={Boolean(errors.weeklyTargetMinutes)}
              placeholder="e.g. 300"
            />
          </FormField>

          <FormField
            label="Colour"
            htmlFor="color"
            error={errors.color}
            hint="Used for this subject across the app."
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
                className="flex-1 font-mono text-xs"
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

function SessionForm({ open, session, subjects, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_SESSION);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      session
        ? {
            subjectId: session.subjectId,
            topicId: session.topicId ?? '',
            studiedOn: session.studiedOn,
            durationMinutes: String(session.durationMinutes),
            notes: session.notes ?? '',
          }
        : EMPTY_SESSION,
    );
  }, [open, session]);

  const selectedSubject = (subjects.data ?? []).find(
    (subject) => subject.id === form.subjectId,
  );
  const topics = selectedSubject?.topics ?? [];

  function update(field, value) {
    setForm((current) => {
      if (field === 'subjectId') {
        return { ...current, subjectId: value, topicId: '' };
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
      subjectId: form.subjectId,
      topicId: form.topicId || null,
      studiedOn: form.studiedOn,
      durationMinutes: Number(form.durationMinutes),
      notes: form.notes.trim() || null,
    };

    try {
      await (session?.id
        ? api.patch(`/study/sessions/${session.id}`, payload)
        : api.post('/study/sessions', payload));
      await onSaved();
      toast.success(session?.id ? 'Study session updated.' : 'Study session logged.');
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
        toast.error('Could not save the study session.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={session?.id ? 'Edit study session' : 'Log study session'}
      description="Record the minutes you actually studied. Honest data beats optimistic data."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="session-form" loading={saving}>
            {session?.id ? 'Save changes' : 'Log session'}
          </Button>
        </>
      }
    >
      <form id="session-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Subject" htmlFor="subjectId" error={errors.subjectId}>
            <Select
              id="subjectId"
              value={form.subjectId}
              onChange={(event) => update('subjectId', event.target.value)}
              invalid={Boolean(errors.subjectId)}
              required
            >
              <option value="">Choose a subject</option>
              {(subjects.data ?? []).map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Topic" htmlFor="topicId" error={errors.topicId}>
            <Select
              id="topicId"
              value={form.topicId}
              onChange={(event) => update('topicId', event.target.value)}
              disabled={topics.length === 0}
            >
              <option value="">
                {topics.length === 0 ? 'No topics for this subject' : 'No specific topic'}
              </option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Date" htmlFor="studiedOn" error={errors.studiedOn}>
            <Input
              id="studiedOn"
              type="date"
              value={form.studiedOn}
              max={todayIso()}
              onChange={(event) => update('studiedOn', event.target.value)}
              invalid={Boolean(errors.studiedOn)}
              required
            />
          </FormField>

          <FormField
            label="Duration (minutes)"
            htmlFor="durationMinutes"
            error={errors.durationMinutes}
          >
            <Input
              id="durationMinutes"
              type="number"
              min="1"
              max="1440"
              step="5"
              value={form.durationMinutes}
              onChange={(event) => update('durationMinutes', event.target.value)}
              invalid={Boolean(errors.durationMinutes)}
              required
            />
          </FormField>
        </div>

        <FormField label="Notes" htmlFor="notes" error={errors.notes}>
          <Textarea
            id="notes"
            rows={3}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            invalid={Boolean(errors.notes)}
            placeholder="What did you cover?"
          />
        </FormField>
      </form>
    </Modal>
  );
}

function SubjectDialog({ subjectId, onClose, onChanged, onEdit, onLogSession }) {
  const toast = useToast();
  const detail = useApi(subjectId ? `/study/subjects/${subjectId}` : '/study/subjects', {
    enabled: Boolean(subjectId),
  });
  const [title, setTitle] = useState('');
  const [targetMinutes, setTargetMinutes] = useState('');
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const subject = detail.data;

  async function addTopic(event) {
    event.preventDefault();
    if (!title.trim() || !subject) return;
    setAdding(true);
    try {
      await api.post(`/study/subjects/${subject.id}/topics`, {
        title: title.trim(),
        targetMinutes: targetMinutes === '' ? null : Number(targetMinutes),
      });
      setTitle('');
      setTargetMinutes('');
      await detail.refetch();
      await onChanged();
      toast.success('Topic added.');
    } catch (error) {
      toast.error(error.message || 'Could not add the topic.');
    } finally {
      setAdding(false);
    }
  }

  async function toggleTopic(topic) {
    setBusyId(topic.id);
    try {
      await api.patch(`/study/topics/${topic.id}`, {
        isCompleted: !topic.isCompleted,
      });
      await detail.refetch();
      await onChanged();
    } catch (error) {
      toast.error(error.message || 'Could not update the topic.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmRemoveTopic() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/study/topics/${pendingDelete.id}`);
      await detail.refetch();
      await onChanged();
      toast.success('Topic deleted.');
      setPendingDelete(null);
    } catch (error) {
      toast.error(error.message || 'Could not delete the topic.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      open={Boolean(subjectId)}
      onClose={onClose}
      title={subject?.name ?? 'Subject details'}
      description={subject?.description || 'Topics and study progress for this subject.'}
      size="lg"
    >
      {detail.loading ? (
        <div className="space-y-3" role="status" aria-label="Loading subject">
          <Skeleton className="h-20" />
          <Skeleton className="h-32" />
        </div>
      ) : detail.error ? (
        <ErrorState
          title="Could not load this subject"
          description={detail.error.message}
          onRetry={detail.refetch}
        />
      ) : subject ? (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">This week</p>
              <p className="mt-0.5 text-lg font-semibold text-ink">
                {formatMinutes(subject.weekMinutes)}
              </p>
              {subject.weeklyTargetMinutes ? (
                <ProgressBar
                  value={(subject.weekMinutes / subject.weeklyTargetMinutes) * 100}
                  className="mt-2"
                  size="sm"
                />
              ) : (
                <p className="mt-0.5 text-[11px] text-faint">No weekly target</p>
              )}
            </div>
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">Total studied</p>
              <p className="mt-0.5 text-lg font-semibold text-ink">
                {formatMinutes(subject.totalMinutes)}
              </p>
              <p className="mt-0.5 text-[11px] text-faint">{subject.sessionCount} sessions</p>
            </div>
            <div className="rounded-control border border-line px-3 py-3">
              <p className="text-xs text-muted">Exam</p>
              <p className="mt-0.5 text-sm font-medium text-ink">
                {formatDate(subject.examDate, 'No exam date')}
              </p>
              <p className="mt-0.5 text-[11px] text-faint">
                {subject.completedTopicCount}/{subject.topicCount} topics complete
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Topics</h3>
              <span className="text-xs text-faint">
                {subject.completedTopicCount}/{subject.topicCount} complete
              </span>
            </div>

            {subject.topics.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                Add topics to track what you have covered.
              </p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-control border border-line">
                {subject.topics.map((topic) => (
                  <li key={topic.id} className="group flex items-center gap-2.5 px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={topic.isCompleted}
                      disabled={busyId === topic.id}
                      onChange={() => toggleTopic(topic)}
                      aria-label={`Toggle topic ${topic.title}`}
                      className="h-4 w-4 accent-[var(--app-accent)]"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={
                          topic.isCompleted
                            ? 'truncate text-sm text-muted line-through'
                            : 'truncate text-sm text-ink'
                        }
                      >
                        {topic.title}
                      </p>
                      {topic.targetMinutes ? (
                        <p className="text-[11px] text-faint">
                          Target {formatMinutes(topic.targetMinutes)}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(topic)}
                      className="rounded p-1 text-faint opacity-100 transition-colors hover:text-danger sm:opacity-0 sm:group-hover:opacity-100"
                      aria-label={`Delete topic ${topic.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={addTopic} className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="New topic"
                aria-label="New topic title"
                maxLength={200}
              />
              <Input
                type="number"
                min="0"
                max="100000"
                step="5"
                value={targetMinutes}
                onChange={(event) => setTargetMinutes(event.target.value)}
                placeholder="Target min"
                aria-label="Topic target minutes"
                className="sm:w-32"
              />
              <Button type="submit" variant="secondary" loading={adding} disabled={!title.trim()}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </form>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onClose();
                  onLogSession(subject.id);
                }}
              >
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                Log session
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(subject);
                }}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit subject
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>

          <ConfirmDialog
            open={Boolean(pendingDelete)}
            onClose={() => setPendingDelete(null)}
            onConfirm={confirmRemoveTopic}
            loading={deleting}
            title="Delete this topic?"
            description={
              pendingDelete
                ? `"${pendingDelete.title}" will be removed. Study sessions logged against it are kept.`
                : ''
            }
          />
        </div>
      ) : null}
    </Modal>
  );
}

function WeeklyChart({ daily }) {
  const max = Math.max(30, ...daily.map((day) => day.minutes));
  return (
    <div className="flex h-36 items-end gap-2 sm:gap-3">
      {daily.map((day) => {
        const height = Math.max(4, Math.round((day.minutes / max) * 100));
        return (
          <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex h-24 w-full items-end">
              <div
                className="w-full rounded-t-md bg-accent/75 transition-[height] duration-300"
                style={{ height: `${height}%` }}
                title={`${formatMinutes(day.minutes)} on ${formatDate(day.date)}`}
              />
            </div>
            <span className="text-[10px] font-medium text-faint">
              {formatDateShort(day.date)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function StudyPage() {
  const toast = useToast();
  const subjects = useApi('/study/subjects');
  const summary = useApi('/study/summary');
  const sessions = useApi('/study/sessions?limit=25');
  const [subjectEditor, setSubjectEditor] = useState({ open: false, subject: null });
  const [sessionEditor, setSessionEditor] = useState({ open: false, session: null });
  const [detailId, setDetailId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const subjectList = subjects.data ?? [];

  async function refreshAll() {
    await Promise.all([subjects.refetch(), summary.refetch(), sessions.refetch()]);
  }

  function openSession(subjectId = '') {
    setSessionEditor({
      open: true,
      session: subjectId
        ? {
            id: null,
            subjectId,
            topicId: '',
            studiedOn: todayIso(),
            durationMinutes: 30,
            notes: '',
          }
        : null,
    });
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'session') {
        await api.delete(`/study/sessions/${pendingDelete.item.id}`);
        toast.success('Study session deleted.');
        setPendingDelete(null);
        await refreshAll();
      } else {
        await api.delete(`/study/subjects/${pendingDelete.item.id}`);
        toast.success('Subject deleted.');
        setPendingDelete(null);
        await refreshAll();
      }
    } catch (error) {
      toast.error(error.message || 'Could not delete this record.');
    } finally {
      setDeleting(false);
    }
  }

  const recent = sessions.data ?? [];
  const weekly = summary.data?.daily ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Grow"
        title="Study"
        description="Build an honest study record by subject, topic and week."
        actions={
          <>
            <Button variant="secondary" onClick={() => setSubjectEditor({ open: true, subject: null })}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              New subject
            </Button>
            <Button onClick={() => openSession()} disabled={subjectList.length === 0}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log session
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Clock3}
          label="Studied today"
          value={formatMinutes(summary.data?.todayMinutes ?? 0)}
          tone="accent"
        />
        <StatCard
          icon={CalendarClock}
          label="This week"
          value={formatMinutes(summary.data?.weekMinutes ?? 0)}
          hint={`${summary.data?.weekStart ?? ''} → ${summary.data?.weekEnd ?? ''}`}
          tone="info"
        />
        <StatCard
          icon={Flame}
          label="Current streak"
          value={`${summary.data?.streak ?? 0} days`}
          tone="warning"
        />
        <StatCard
          icon={GraduationCap}
          label="Total studied"
          value={formatMinutes(summary.data?.totalMinutes ?? 0)}
          hint={`${summary.data?.sessionCount ?? 0} sessions`}
          tone="positive"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Last seven days</CardTitle>
            <p className="mt-1 text-sm text-muted">Minutes studied per day.</p>
          </CardHeader>
          <CardContent>
            {summary.loading ? (
              <Skeleton className="h-36" />
            ) : weekly.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">
                Log a session to start the chart.
              </p>
            ) : (
              <WeeklyChart daily={weekly} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top subjects this week</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.loading ? (
              <Skeleton className="h-32" />
            ) : (summary.data?.topSubjects ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">
                No study time logged this week yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {summary.data.topSubjects.map((subject) => (
                  <li key={subject.id}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="inline-flex min-w-0 items-center gap-2 text-ink">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: subject.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{subject.name}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted">
                        {formatMinutes(subject.minutes)}
                      </span>
                    </div>
                    <ProgressBar
                      value={
                        summary.data.weekMinutes > 0
                          ? (subject.minutes / summary.data.weekMinutes) * 100
                          : 0
                      }
                      className="mt-1.5"
                      size="sm"
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight text-ink">Subjects</h2>
          <span className="text-xs text-faint">{subjectList.length} total</span>
        </div>

        {subjects.loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-48" />
            ))}
          </div>
        ) : subjects.error ? (
          <Card>
            <ErrorState
              title="Could not load subjects"
              description={subjects.error.message}
              onRetry={subjects.refetch}
            />
          </Card>
        ) : subjectList.length === 0 ? (
          <Card>
            <EmptyState
              icon={GraduationCap}
              title="No subjects yet"
              description="Add a subject, create topics and log your first study session."
              action={
                <Button onClick={() => setSubjectEditor({ open: true, subject: null })}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New subject
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {subjectList.map((subject) => (
              <Card key={subject.id}>
                <CardContent>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: subject.color }}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          onClick={() => setDetailId(subject.id)}
                          className="truncate text-left text-base font-semibold tracking-tight text-ink hover:text-accent"
                        >
                          {subject.name}
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-faint">
                        {subject.examDate
                          ? `Exam ${formatDate(subject.examDate)}`
                          : 'No exam date'}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2"
                        onClick={() => setSubjectEditor({ open: true, subject })}
                        aria-label={`Edit ${subject.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2 hover:text-danger"
                        onClick={() => setPendingDelete({ kind: 'subject', item: subject })}
                        aria-label={`Delete ${subject.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {subject.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">
                      {subject.description}
                    </p>
                  ) : null}

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>This week</span>
                      <span className="text-ink">
                        {formatMinutes(subject.weekMinutes)}
                        {subject.weeklyTargetMinutes
                          ? ` / ${formatMinutes(subject.weeklyTargetMinutes)}`
                          : ''}
                      </span>
                    </div>
                    <ProgressBar
                      value={
                        subject.weeklyTargetMinutes
                          ? (subject.weekMinutes / subject.weeklyTargetMinutes) * 100
                          : 0
                      }
                      className="mt-1.5"
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint">
                    <span>{subject.topicCount} topics · {subject.completedTopicCount} done</span>
                    <span>Total {formatMinutes(subject.totalMinutes)}</span>
                    {subject.weeklyTargetMinutes && subject.weekMinutes >= subject.weeklyTargetMinutes ? (
                      <Badge variant="success">Target met</Badge>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <Button variant="secondary" size="sm" onClick={() => setDetailId(subject.id)}>
                      Topics
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openSession(subject.id)}>
                      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Log time
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Recent sessions</CardTitle>
            <p className="mt-1 text-sm text-muted">The latest 25 study sessions.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => openSession()} disabled={subjectList.length === 0}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Log
          </Button>
        </CardHeader>
        <CardContent className="px-0 pb-0 pt-2 sm:px-0">
          {sessions.loading ? (
            <div className="space-y-2 px-5 pb-5 sm:px-6">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-12" />
              ))}
            </div>
          ) : sessions.error ? (
            <ErrorState
              title="Could not load sessions"
              description={sessions.error.message}
              onRetry={sessions.refetch}
            />
          ) : recent.length === 0 ? (
            <EmptyState
              icon={Clock3}
              title="No study sessions yet"
              description="Log the time you study to build a weekly picture."
            />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {recent.map((session) => (
                <li
                  key={session.id}
                  className="group flex items-center gap-3 px-5 py-3 sm:px-6"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: session.subject?.color ?? '#64748b' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {session.subject?.name ?? 'Subject'}
                      {session.topic ? (
                        <span className="font-normal text-muted"> · {session.topic.title}</span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-faint">
                      {formatDate(session.studiedOn)}
                      {session.notes ? ` · ${session.notes}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-ink">
                    {formatMinutes(session.durationMinutes)}
                  </span>
                  <div className="flex shrink-0 gap-0.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="px-2"
                      onClick={() => setSessionEditor({ open: true, session })}
                      aria-label={`Edit session from ${formatDate(session.studiedOn)}`}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="px-2 hover:text-danger"
                      onClick={() => setPendingDelete({ kind: 'session', item: session })}
                      aria-label={`Delete session from ${formatDate(session.studiedOn)}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <SubjectForm
        open={subjectEditor.open}
        subject={subjectEditor.subject}
        onClose={() => setSubjectEditor({ open: false, subject: null })}
        onSaved={refreshAll}
      />

      <SessionForm
        open={sessionEditor.open}
        session={sessionEditor.session}
        subjects={subjects}
        onClose={() => setSessionEditor({ open: false, session: null })}
        onSaved={refreshAll}
      />

      <SubjectDialog
        subjectId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={refreshAll}
        onEdit={(subject) => setSubjectEditor({ open: true, subject })}
        onLogSession={(subjectId) => openSession(subjectId)}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={
          pendingDelete?.kind === 'session' ? 'Delete this study session?' : 'Delete this subject?'
        }
        description={
          pendingDelete?.kind === 'session'
            ? 'This session will be permanently removed from your study record.'
            : pendingDelete?.kind === 'subject'
              ? `"${pendingDelete.item.name}" will be removed along with its topics and study sessions. This cannot be undone.`
              : ''
        }
      />
    </div>
  );
}
