import { useEffect, useMemo, useState } from 'react';
import {
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useDebounced } from '../hooks/useDebounced.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../lib/dates.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardContent } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { FormField, Input, Select } from '../components/ui/Field.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { Textarea } from '../components/ui/Textarea.jsx';
import { cn } from '../lib/cn.js';

const EMPTY_DRAFT = { title: '', content: '', categoryId: '', isPinned: false };

function toDraft(note) {
  return {
    title: note.title,
    content: note.content,
    categoryId: note.category?.id ?? '',
    isPinned: note.isPinned,
  };
}

export default function NotesPage() {
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [selection, setSelection] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [baseline, setBaseline] = useState(EMPTY_DRAFT);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isNew = selection === 'new';
  const query = new URLSearchParams();
  if (debouncedSearch.trim()) query.set('search', debouncedSearch.trim());
  if (filter === 'pinned') query.set('pinned', 'true');

  const notes = useApi(`/notes?${query.toString()}`);
  const categories = useApi('/categories?type=NOTE');
  const detail = useApi(!isNew && selection ? `/notes/${selection}` : '/notes', {
    enabled: Boolean(selection) && !isNew,
  });

  useEffect(() => {
    if (!selection) {
      setDraft(EMPTY_DRAFT);
      setBaseline(EMPTY_DRAFT);
      return;
    }
    if (isNew) {
      setDraft(EMPTY_DRAFT);
      setBaseline(EMPTY_DRAFT);
      setErrors({});
      return;
    }
    if (detail.data) {
      const next = toDraft(detail.data);
      setDraft(next);
      setBaseline(next);
      setErrors({});
    }
  }, [selection, isNew, detail.data]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  const list = notes.data ?? [];

  const pinnedCount = useMemo(
    () => list.filter((note) => note.isPinned).length,
    [list],
  );

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function startNew() {
    setSelection('new');
    setDraft(EMPTY_DRAFT);
    setBaseline(EMPTY_DRAFT);
    setErrors({});
  }

  async function save() {
    if (!draft.title.trim()) {
      setErrors({ title: 'Give the note a title.' });
      return;
    }
    setSaving(true);
    setErrors({});
    const payload = {
      title: draft.title.trim(),
      content: draft.content,
      categoryId: draft.categoryId || null,
      isPinned: draft.isPinned,
    };

    try {
      const saved = isNew
        ? await api.post('/notes', payload)
        : await api.patch(`/notes/${selection}`, payload);
      const next = toDraft(saved);
      setDraft(next);
      setBaseline(next);
      await notes.refetch();
      if (isNew) setSelection(saved.id);
      toast.success(isNew ? 'Note created.' : 'Note saved.');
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
        toast.error('Could not save the note.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function quickPin(note) {
    try {
      await api.patch(`/notes/${note.id}`, { isPinned: !note.isPinned });
      await notes.refetch();
      if (selection === note.id) await detail.refetch();
    } catch (error) {
      toast.error(error.message || 'Could not update the note.');
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/notes/${pendingDelete.id}`);
      toast.success('Note deleted.');
      setPendingDelete(null);
      if (selection === pendingDelete.id) setSelection(null);
      await notes.refetch();
    } catch (error) {
      toast.error(error.message || 'Could not delete the note.');
    } finally {
      setDeleting(false);
    }
  }

  const editing = Boolean(selection);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Life"
        title="Notes"
        description="Capture ideas, decisions and reference material. Everything stays searchable and local."
        actions={
          <Button onClick={startNew}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New note
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl
          options={[
            { value: 'all', label: 'All notes' },
            { value: 'pinned', label: 'Pinned', count: pinnedCount },
          ]}
          value={filter}
          onChange={setFilter}
          label="Filter notes"
        />
        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notes"
            aria-label="Search notes"
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
        <Card className="self-start overflow-hidden">
          {notes.loading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-20" />
              ))}
            </div>
          ) : notes.error ? (
            <ErrorState
              title="Could not load notes"
              description={notes.error.message}
              onRetry={notes.refetch}
            />
          ) : list.length === 0 ? (
            <EmptyState
              icon={StickyNote}
              title={debouncedSearch ? 'No matching notes' : 'No notes yet'}
              description={
                debouncedSearch
                  ? 'Try a different search term.'
                  : 'Write your first note to capture something worth keeping.'
              }
              action={
                <Button size="sm" onClick={startNew}>
                  New note
                </Button>
              }
              className="py-8"
            />
          ) : (
            <ul className="max-h-[32rem] divide-y divide-line overflow-y-auto scrollbar-thin">
              {list.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    onClick={() => setSelection(note.id)}
                    className={cn(
                      'group w-full px-4 py-3 text-left transition-colors hover:bg-surface-muted/50',
                      selection === note.id && 'bg-accent-soft/60',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-ink">{note.title}</p>
                      {note.isPinned ? (
                        <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-label="Pinned" />
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                      {note.content || 'Empty note'}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-faint">{formatDate(note.updatedAt)}</span>
                      {note.category ? (
                        <span className="inline-flex min-w-0 items-center gap-1 text-[10px] text-faint">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: note.category.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{note.category.name}</span>
                        </span>
                      ) : null}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="min-h-[26rem]">
          {!editing ? (
            <EmptyState
              icon={StickyNote}
              title="Choose a note or start a new one"
              description="Notes are stored in SQLite on this computer and are never sent anywhere."
              action={
                <Button onClick={startNew}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New note
                </Button>
              }
              className="py-16"
            />
          ) : detail.loading && !isNew ? (
            <div className="space-y-3 p-5 sm:p-6" role="status" aria-label="Loading note">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-40" />
            </div>
          ) : detail.error && !isNew ? (
            <ErrorState
              title="Could not load this note"
              description={detail.error.message}
              onRetry={detail.refetch}
            />
          ) : (
            <CardContent className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={isNew ? 'info' : 'neutral'}>
                    {isNew ? 'New note' : 'Editing'}
                  </Badge>
                  {dirty ? <Badge variant="warning">Unsaved changes</Badge> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => update('isPinned', !draft.isPinned)}
                    aria-pressed={draft.isPinned}
                  >
                    <Pin
                      className={cn('h-3.5 w-3.5', draft.isPinned && 'text-accent')}
                      aria-hidden="true"
                    />
                    {draft.isPinned ? 'Pinned' : 'Pin note'}
                  </Button>
                  {!isNew ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="hover:text-danger"
                      onClick={() => setPendingDelete(detail.data ?? { id: selection, title: draft.title })}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    loading={saving}
                    onClick={save}
                    disabled={!dirty || !draft.title.trim()}
                  >
                    Save note
                  </Button>
                </div>
              </div>

              <FormField label="Title" htmlFor="title" error={errors.title}>
                <Input
                  id="title"
                  value={draft.title}
                  onChange={(event) => update('title', event.target.value)}
                  invalid={Boolean(errors.title)}
                  maxLength={200}
                  placeholder="Note title"
                  required
                />
              </FormField>

              <FormField label="Category" htmlFor="categoryId" error={errors.categoryId}>
                <Select
                  id="categoryId"
                  value={draft.categoryId}
                  onChange={(event) => update('categoryId', event.target.value)}
                  className="max-w-xs"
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
                label="Content"
                htmlFor="content"
                error={errors.content}
                hint="Plain text. Markdown is not rendered."
              >
                <Textarea
                  id="content"
                  rows={14}
                  value={draft.content}
                  onChange={(event) => update('content', event.target.value)}
                  invalid={Boolean(errors.content)}
                  placeholder="Start writing…"
                  className="min-h-[18rem] font-mono text-[13px] leading-6"
                />
              </FormField>
            </CardContent>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this note?"
        description={
          pendingDelete
            ? `"${pendingDelete.title || 'Untitled note'}" will be permanently removed. This cannot be undone.`
            : ''
        }
      />
    </div>
  );
}
