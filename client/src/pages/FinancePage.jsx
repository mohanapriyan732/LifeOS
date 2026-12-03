import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  PiggyBank,
  Plus,
  Pencil,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { api, ApiError } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useSettings } from '../context/SettingsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { TRANSACTION_TYPES, optionFor } from '../lib/labels.js';
import {
  amountToCents,
  centsToAmount,
  formatCompactCurrency,
  formatCurrency,
} from '../lib/format.js';
import {
  formatDate,
  formatMonth,
  monthBounds,
  monthKey,
  todayIso,
} from '../lib/dates.js';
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
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Textarea } from '../components/ui/Textarea.jsx';

const EMPTY_TRANSACTION = {
  type: 'EXPENSE',
  amount: '',
  description: '',
  occurredOn: todayIso(),
  categoryId: '',
  notes: '',
};

const EMPTY_SAVINGS = {
  name: '',
  target: '',
  saved: '0',
  targetDate: '',
  note: '',
};

function TransactionForm({ open, transaction, categories, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_TRANSACTION);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      transaction
        ? {
            type: transaction.type,
            amount: centsToAmount(transaction.amountCents),
            description: transaction.description,
            occurredOn: transaction.occurredOn,
            categoryId: transaction.category?.id ?? '',
            notes: transaction.notes ?? '',
          }
        : EMPTY_TRANSACTION,
    );
  }, [open, transaction]);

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
    const amountCents = amountToCents(form.amount);
    if (!amountCents) {
      setErrors({ amountCents: 'Enter a positive amount with up to two decimals.' });
      toast.error('Enter a valid amount.');
      return;
    }

    setSaving(true);
    setErrors({});
    const payload = {
      type: form.type,
      amountCents,
      description: form.description.trim(),
      occurredOn: form.occurredOn,
      categoryId: form.categoryId || null,
      notes: form.notes.trim() || null,
    };

    try {
      await (transaction
        ? api.patch(`/finance/transactions/${transaction.id}`, payload)
        : api.post('/finance/transactions', payload));
      await onSaved();
      toast.success(transaction ? 'Transaction updated.' : 'Transaction added.');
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
        toast.error('Could not save the transaction.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={transaction ? 'Edit transaction' : 'New transaction'}
      description="Amounts are stored as whole cents, so totals stay exact."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="transaction-form" loading={saving}>
            {transaction ? 'Save changes' : 'Add transaction'}
          </Button>
        </>
      }
    >
      <form id="transaction-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Type" htmlFor="type" error={errors.type}>
            <Select
              id="type"
              value={form.type}
              onChange={(event) => update('type', event.target.value)}
            >
              {TRANSACTION_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Amount" htmlFor="amountCents" error={errors.amountCents}>
            <Input
              id="amountCents"
              inputMode="decimal"
              value={form.amount}
              onChange={(event) => update('amount', event.target.value)}
              invalid={Boolean(errors.amountCents)}
              placeholder="0.00"
              required
              autoFocus
            />
          </FormField>
        </div>

        <FormField label="Description" htmlFor="description" error={errors.description}>
          <Input
            id="description"
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            invalid={Boolean(errors.description)}
            maxLength={200}
            required
            placeholder="e.g. Groceries"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Date" htmlFor="occurredOn" error={errors.occurredOn}>
            <Input
              id="occurredOn"
              type="date"
              value={form.occurredOn}
              onChange={(event) => update('occurredOn', event.target.value)}
              invalid={Boolean(errors.occurredOn)}
              required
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

        <FormField label="Notes" htmlFor="notes" error={errors.notes}>
          <Textarea
            id="notes"
            rows={2}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            invalid={Boolean(errors.notes)}
            placeholder="Optional detail"
          />
        </FormField>
      </form>
    </Modal>
  );
}

function SavingsForm({ open, goal, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_SAVINGS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      goal
        ? {
            name: goal.name,
            target: centsToAmount(goal.targetCents),
            saved: centsToAmount(goal.savedCents),
            targetDate: goal.targetDate ?? '',
            note: goal.note ?? '',
          }
        : EMPTY_SAVINGS,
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
    const targetCents = amountToCents(form.target);
    const savedCents = form.saved === '' ? 0 : amountToCents(form.saved);
    if (!targetCents || savedCents === null) {
      setErrors({ targetCents: 'Enter a valid target amount.' });
      toast.error('Enter valid savings amounts.');
      return;
    }

    setSaving(true);
    setErrors({});
    const payload = {
      name: form.name.trim(),
      targetCents,
      savedCents,
      targetDate: form.targetDate || null,
      note: form.note.trim() || null,
    };

    try {
      await (goal
        ? api.patch(`/finance/savings-goals/${goal.id}`, payload)
        : api.post('/finance/savings-goals', payload));
      await onSaved();
      toast.success(goal ? 'Savings goal updated.' : 'Savings goal created.');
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
        toast.error('Could not save the savings goal.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? 'Edit savings goal' : 'New savings goal'}
      description="Set money aside for something specific and watch the balance grow."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="savings-form" loading={saving}>
            {goal ? 'Save changes' : 'Create savings goal'}
          </Button>
        </>
      }
    >
      <form id="savings-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            invalid={Boolean(errors.name)}
            maxLength={160}
            required
            autoFocus
            placeholder="e.g. Emergency fund"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Target amount" htmlFor="targetCents" error={errors.targetCents}>
            <Input
              id="targetCents"
              inputMode="decimal"
              value={form.target}
              onChange={(event) => update('target', event.target.value)}
              invalid={Boolean(errors.targetCents)}
              placeholder="0.00"
              required
            />
          </FormField>

          <FormField label="Saved so far" htmlFor="savedCents" error={errors.savedCents}>
            <Input
              id="savedCents"
              inputMode="decimal"
              value={form.saved}
              onChange={(event) => update('saved', event.target.value)}
              invalid={Boolean(errors.savedCents)}
              placeholder="0.00"
            />
          </FormField>

          <FormField label="Target date" htmlFor="targetDate" error={errors.targetDate}>
            <Input
              id="targetDate"
              type="date"
              value={form.targetDate}
              onChange={(event) => update('targetDate', event.target.value)}
              invalid={Boolean(errors.targetDate)}
            />
          </FormField>
        </div>

        <FormField label="Note" htmlFor="note" error={errors.note}>
          <Textarea
            id="note"
            rows={2}
            value={form.note}
            onChange={(event) => update('note', event.target.value)}
            invalid={Boolean(errors.note)}
            placeholder="Optional purpose or plan"
          />
        </FormField>
      </form>
    </Modal>
  );
}

function AdjustSavingsForm({ goal, open, onClose, onSaved, currency }) {
  const toast = useToast();
  const [mode, setMode] = useState('deposit');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode('deposit');
    setAmount('');
    setErrors({});
  }, [open, goal?.id]);

  async function handleSubmit(event) {
    event.preventDefault();
    const amountCents = amountToCents(amount);
    if (amountCents === null) {
      setErrors({ amountCents: 'Enter a valid amount.' });
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      await api.post(`/finance/savings-goals/${goal.id}/adjust`, {
        mode,
        amountCents,
      });
      await onSaved();
      toast.success('Savings balance updated.');
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields || {});
        toast.error(error.message);
      } else {
        toast.error('Could not update the savings balance.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? `Adjust ${goal.name}` : 'Adjust savings'}
      description={
        goal
          ? `Currently saved: ${formatCurrency(goal.savedCents / 100, currency)}`
          : ''
      }
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="adjust-form" loading={saving}>
            Update balance
          </Button>
        </>
      }
    >
      <form id="adjust-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Action" htmlFor="mode" error={errors.mode}>
          <Select id="mode" value={mode} onChange={(event) => setMode(event.target.value)}>
            <option value="deposit">Add money</option>
            <option value="withdraw">Withdraw money</option>
            <option value="set">Set exact balance</option>
          </Select>
        </FormField>
        <FormField label="Amount" htmlFor="amountCents" error={errors.amountCents}>
          <Input
            id="amountCents"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            invalid={Boolean(errors.amountCents)}
            placeholder="0.00"
            required
            autoFocus
          />
        </FormField>
      </form>
    </Modal>
  );
}

function TrendChart({ trend, currency }) {
  const max = Math.max(
    1,
    ...trend.flatMap((point) => [point.incomeCents, point.expenseCents]),
  );
  return (
    <div>
      <div className="flex h-32 items-end gap-3">
        {trend.map((point) => (
          <div key={point.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex h-24 w-full items-end justify-center gap-1">
              <div
                className="w-1/2 max-w-3 rounded-t bg-positive/75"
                style={{ height: `${Math.max(3, (point.incomeCents / max) * 100)}%` }}
                title={`Income ${formatCurrency(point.incomeCents / 100, currency)}`}
              />
              <div
                className="w-1/2 max-w-3 rounded-t bg-danger/70"
                style={{ height: `${Math.max(3, (point.expenseCents / max) * 100)}%` }}
                title={`Expenses ${formatCurrency(point.expenseCents / 100, currency)}`}
              />
            </div>
            <span className="text-[10px] font-medium text-faint">
              {formatMonth(point.month).slice(0, 3)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-positive" aria-hidden="true" />
          Income
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
          Expenses
        </span>
      </div>
    </div>
  );
}

export default function FinancePage() {
  const toast = useToast();
  const { settings } = useSettings();
  const currency = settings?.currency ?? 'USD';
  const [month, setMonth] = useState(monthKey());
  const [typeFilter, setTypeFilter] = useState('all');
  const [transactionEditor, setTransactionEditor] = useState({ open: false, transaction: null });
  const [savingsEditor, setSavingsEditor] = useState({ open: false, goal: null });
  const [adjustGoal, setAdjustGoal] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const bounds = useMemo(() => monthBounds(month), [month]);
  const summary = useApi(
    `/finance/summary?from=${bounds.from}&to=${bounds.to}`,
  );
  const transactions = useApi(
    `/finance/transactions?from=${bounds.from}&to=${bounds.to}&limit=500`,
  );
  const categories = useApi('/categories?type=TRANSACTION');

  const data = summary.data;
  const list = transactions.data ?? [];

  const filtered = useMemo(
    () => (typeFilter === 'all' ? list : list.filter((item) => item.type === typeFilter)),
    [list, typeFilter],
  );

  const topCategories = useMemo(() => {
    const items = (data?.byCategory ?? []).filter(
      (category) => category.expenseCents > 0 || category.incomeCents > 0,
    );
    return items.slice(0, 6);
  }, [data]);

  const maxCategory = Math.max(
    1,
    ...topCategories.map((category) => category.expenseCents + category.incomeCents),
  );

  async function refreshAll() {
    await Promise.all([summary.refetch(), transactions.refetch()]);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'transaction') {
        await api.delete(`/finance/transactions/${pendingDelete.item.id}`);
        toast.success('Transaction deleted.');
      } else {
        await api.delete(`/finance/savings-goals/${pendingDelete.item.id}`);
        toast.success('Savings goal deleted.');
      }
      setPendingDelete(null);
      await refreshAll();
    } catch (error) {
      toast.error(error.message || 'Could not delete this record.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Life"
        title="Finance"
        description="See the month clearly: what came in, what went out and what you are saving for."
        actions={
          <>
            <Button variant="secondary" onClick={() => setSavingsEditor({ open: true, goal: null })}>
              <PiggyBank className="h-4 w-4" aria-hidden="true" />
              Savings goal
            </Button>
            <Button onClick={() => setTransactionEditor({ open: true, transaction: null })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New transaction
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <label htmlFor="finance-month" className="mb-1.5 block text-xs font-medium text-muted">
            Reporting month
          </label>
          <Input
            id="finance-month"
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value || monthKey())}
            className="w-full sm:w-52"
          />
        </div>
        <p className="text-xs leading-5 text-faint">
          {formatDate(bounds.from)} → {formatDate(bounds.to)} · Amounts in {currency}
        </p>
      </div>

      {summary.loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-24" />
          ))}
        </div>
      ) : summary.error ? (
        <Card>
          <ErrorState
            title="Could not load your finances"
            description={summary.error.message}
            onRetry={summary.refetch}
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={ArrowDownLeft}
              label="Income"
              value={formatCurrency(data.incomeCents / 100, currency)}
              hint={`${data.transactionCount} transactions`}
              tone="positive"
            />
            <StatCard
              icon={ArrowUpRight}
              label="Expenses"
              value={formatCurrency(data.expenseCents / 100, currency)}
              hint="This month"
              tone="danger"
            />
            <StatCard
              icon={Wallet}
              label="Balance"
              value={formatCurrency(data.balanceCents / 100, currency)}
              hint={data.balanceCents >= 0 ? 'Money left over' : 'Spending above income'}
              tone={data.balanceCents >= 0 ? 'accent' : 'warning'}
            />
            <StatCard
              icon={PiggyBank}
              label="Saved"
              value={formatCurrency(data.savingsSavedCents / 100, currency)}
              hint={`of ${formatCurrency(data.savingsTargetCents / 100, currency)} target`}
              tone="info"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Six-month trend</CardTitle>
                <p className="mt-1 text-sm text-muted">Income and spending by month.</p>
              </CardHeader>
              <CardContent>
                <TrendChart trend={data.trend} currency={currency} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>By category</CardTitle>
                <p className="mt-1 text-sm text-muted">Activity this month.</p>
              </CardHeader>
              <CardContent>
                {topCategories.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">
                    No categorised activity this month.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {topCategories.map((category) => {
                      const total = category.expenseCents + category.incomeCents;
                      return (
                        <li key={category.id}>
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <span className="inline-flex min-w-0 items-center gap-1.5 text-ink">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: category.color }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{category.name}</span>
                            </span>
                            <span className="shrink-0 text-muted">
                              {formatCurrency(total / 100, currency)}
                            </span>
                          </div>
                          <ProgressBar value={(total / maxCategory) * 100} className="mt-1.5" size="sm" />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Transactions</CardTitle>
              <p className="mt-1 text-sm text-muted">For the selected month.</p>
            </div>
            <SegmentedControl
              options={[
                { value: 'all', label: 'All' },
                { value: 'INCOME', label: 'Income' },
                { value: 'EXPENSE', label: 'Expense' },
              ]}
              value={typeFilter}
              onChange={setTypeFilter}
              label="Filter transactions by type"
            />
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {transactions.loading ? (
              <div className="space-y-2 px-5 pb-5 sm:px-6">
                {[0, 1, 2].map((item) => (
                  <Skeleton key={item} className="h-12" />
                ))}
              </div>
            ) : transactions.error ? (
              <ErrorState
                title="Could not load transactions"
                description={transactions.error.message}
                onRetry={transactions.refetch}
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="No transactions in this view"
                description="Add income or spending for this month, or choose a different month."
                action={
                  <Button onClick={() => setTransactionEditor({ open: true, transaction: null })}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    New transaction
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {filtered.map((transaction) => {
                  const type = optionFor(TRANSACTION_TYPES, transaction.type);
                  const income = transaction.type === 'INCOME';
                  return (
                    <li
                      key={transaction.id}
                      className="group flex items-center gap-3 px-5 py-3 sm:px-6"
                    >
                      <span
                        className={
                          income
                            ? 'grid h-8 w-8 shrink-0 place-items-center rounded-full bg-positive-soft text-positive'
                            : 'grid h-8 w-8 shrink-0 place-items-center rounded-full bg-danger-soft text-danger'
                        }
                      >
                        {income ? (
                          <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">
                          {transaction.description}
                        </p>
                        <p className="truncate text-xs text-faint">
                          {formatDate(transaction.occurredOn)}
                          {transaction.category ? ` · ${transaction.category.name}` : ''}
                          {transaction.notes ? ` · ${transaction.notes}` : ''}
                        </p>
                      </div>
                      <span
                        className={
                          income
                            ? 'shrink-0 text-sm font-semibold text-positive'
                            : 'shrink-0 text-sm font-semibold text-danger'
                        }
                      >
                        {income ? '+' : '−'}
                        {formatCurrency(transaction.amountCents / 100, currency)}
                      </span>
                      <div className="flex shrink-0 gap-0.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="px-2"
                          onClick={() =>
                            setTransactionEditor({ open: true, transaction })
                          }
                          aria-label={`Edit ${transaction.description}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="px-2 hover:text-danger"
                          onClick={() =>
                            setPendingDelete({ kind: 'transaction', item: transaction })
                          }
                          aria-label={`Delete ${transaction.description}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Savings goals</CardTitle>
              <p className="mt-1 text-sm text-muted">
                {formatCompactCurrency(data?.savingsSavedCents / 100 ?? 0, currency)} saved
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSavingsEditor({ open: true, goal: null })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {(data?.savingsGoals ?? []).length === 0 ? (
              <EmptyState
                icon={Target}
                title="No savings goals"
                description="Create a goal for something you are setting money aside for."
                action={
                  <Button size="sm" onClick={() => setSavingsEditor({ open: true, goal: null })}>
                    Create goal
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {data.savingsGoals.map((goal) => (
                  <li key={goal.id} className="px-5 py-4 sm:px-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{goal.name}</p>
                        <p className="mt-0.5 text-[11px] text-faint">
                          {formatCurrency(goal.savedCents / 100, currency)} of{' '}
                          {formatCurrency(goal.targetCents / 100, currency)}
                          {goal.targetDate ? ` · ${formatDate(goal.targetDate)}` : ''}
                        </p>
                      </div>
                      <Badge variant={goal.completedAt ? 'success' : 'info'}>
                        {goal.completedAt ? 'Reached' : `${goal.progress}%`}
                      </Badge>
                    </div>
                    <ProgressBar
                      value={goal.progress}
                      tone={goal.completedAt ? 'positive' : 'accent'}
                      className="mt-2"
                      size="sm"
                    />
                    {goal.note ? (
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">{goal.note}</p>
                    ) : null}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setAdjustGoal(goal)}
                      >
                        <PiggyBank className="h-3.5 w-3.5" aria-hidden="true" />
                        Adjust
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSavingsEditor({ open: true, goal })}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="hover:text-danger"
                        onClick={() => setPendingDelete({ kind: 'savings', item: goal })}
                      >
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <TransactionForm
        open={transactionEditor.open}
        transaction={transactionEditor.transaction}
        categories={categories}
        onClose={() => setTransactionEditor({ open: false, transaction: null })}
        onSaved={refreshAll}
      />

      <SavingsForm
        open={savingsEditor.open}
        goal={savingsEditor.goal}
        onClose={() => setSavingsEditor({ open: false, goal: null })}
        onSaved={refreshAll}
      />

      <AdjustSavingsForm
        goal={adjustGoal}
        open={Boolean(adjustGoal)}
        currency={currency}
        onClose={() => setAdjustGoal(null)}
        onSaved={refreshAll}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title={
          pendingDelete?.kind === 'transaction'
            ? 'Delete this transaction?'
            : 'Delete this savings goal?'
        }
        description={
          pendingDelete?.kind === 'transaction'
            ? `"${pendingDelete.item.description}" will be permanently removed from your records.`
            : pendingDelete?.kind === 'savings'
              ? `"${pendingDelete.item.name}" and its saved balance will be permanently removed.`
              : ''
        }
      />
    </div>
  );
}
