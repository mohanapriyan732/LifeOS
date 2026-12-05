import { useEffect, useMemo, useState } from 'react';
import {
  CalendarRange,
  Coins,
  Database,
  Globe2,
  Moon,
  RotateCcw,
  Save,
  Sun,
  UserRound,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api, ApiError } from '../lib/api.js';
import { currencyLabel, formatWeekStart } from '../lib/format.js';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/Card.jsx';
import { FormField, Input, Select } from '../components/ui/Field.jsx';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { useApi } from '../hooks/useApi.js';

const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'INR',
  'NGN',
  'CAD',
  'AUD',
  'JPY',
  'CNY',
  'BRL',
  'ZAR',
  'KES',
  'GHS',
  'AED',
  'SGD',
  'CHF',
  'SEK',
  'NOK',
  'DKK',
  'MXN',
];

function getTimezones(current) {
  let zones = [];
  try {
    zones = Intl.supportedValuesOf?.('timeZone') ?? [];
  } catch {
    zones = [];
  }
  const fallback = ['UTC', 'Asia/Kolkata', 'Europe/London', 'America/New_York'];
  const combined = new Set([...zones, ...fallback]);
  if (current) combined.add(current);
  return [...combined].sort();
}

function SettingsSection({ icon: Icon, title, description, children }) {
  return (
    <div className="grid gap-5 px-5 py-6 sm:grid-cols-[15rem_1fr] sm:px-6">
      <div>
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
        </div>
        <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
      </div>
      <div>{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { user, settings, refetch } = useSettings();
  const { theme } = useTheme();
  const toast = useToast();
  const health = useApi('/health');

  const baseline = useMemo(
    () => ({
      displayName: user?.name ?? '',
      currency: settings?.currency ?? 'USD',
      timezone: settings?.timezone ?? 'UTC',
      weekStartsOn: String(settings?.weekStartsOn ?? 1),
    }),
    [user?.name, settings?.currency, settings?.timezone, settings?.weekStartsOn],
  );

  const [form, setForm] = useState(baseline);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(baseline);
  }, [baseline]);

  const timezones = useMemo(
    () => getTimezones(form.timezone),
    [form.timezone],
  );
  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);

  function updateField(field, value) {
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
    setErrors({});
    setSaving(true);

    try {
      await api.patch('/settings', {
        displayName: form.displayName.trim(),
        currency: form.currency,
        timezone: form.timezone.trim(),
        weekStartsOn: Number(form.weekStartsOn),
      });
      await refetch();
      toast.success('Workspace settings saved.');
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields || {});
        toast.error(error.message);
        const firstField = error.fields
          ? Object.keys(error.fields).find((key) =>
              document.getElementById(key),
            )
          : null;
        if (firstField) {
          window.requestAnimationFrame(() => {
            document.getElementById(firstField)?.focus();
          });
        }
      } else {
        toast.error('Could not save settings. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setForm(baseline);
    setErrors({});
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Personalise how LifeOS speaks to you. These preferences are saved to your local database."
        actions={
          dirty ? (
            <Badge variant="warning">Unsaved changes</Badge>
          ) : (
            <Badge variant="success">All changes saved</Badge>
          )
        }
      />

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card>
          <CardHeader className="border-b border-line">
            <CardTitle>Profile</CardTitle>
            <p className="mt-1 text-sm leading-6 text-muted">
              This account exists only on this computer. No password is needed
              in the local version.
            </p>
          </CardHeader>

          <SettingsSection
            icon={UserRound}
            title="Your name"
            description="Used for the greeting on your dashboard."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Display name"
                htmlFor="displayName"
                error={errors.displayName}
              >
                <Input
                  id="displayName"
                  name="displayName"
                  value={form.displayName}
                  onChange={(event) =>
                    updateField('displayName', event.target.value)
                  }
                  invalid={Boolean(errors.displayName)}
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </FormField>

              <FormField
                label="Email"
                htmlFor="email"
                hint="Authentication will replace this local account before cloud deployment."
              >
                <Input
                  id="email"
                  name="email"
                  value={user?.email || ''}
                  disabled
                />
              </FormField>
            </div>
          </SettingsSection>

          <div className="border-t border-line" />

          <SettingsSection
            icon={Coins}
            title="Money and dates"
            description="Used across finance, calendars and date calculations."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Currency"
                htmlFor="currency"
                error={errors.currency}
                hint={`Preview: ${new Intl.NumberFormat(undefined, {
                  style: 'currency',
                  currency: form.currency || 'USD',
                }).format(1250.5)}`}
              >
                <Select
                  id="currency"
                  name="currency"
                  value={form.currency}
                  onChange={(event) =>
                    updateField('currency', event.target.value)
                  }
                  invalid={Boolean(errors.currency)}
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {currencyLabel(code)}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label="Week starts on"
                htmlFor="weekStartsOn"
                error={errors.weekStartsOn}
                hint="Used by the calendar and weekly habit progress."
              >
                <Select
                  id="weekStartsOn"
                  name="weekStartsOn"
                  value={form.weekStartsOn}
                  onChange={(event) =>
                    updateField('weekStartsOn', event.target.value)
                  }
                  invalid={Boolean(errors.weekStartsOn)}
                >
                  <option value="1">{formatWeekStart(1)}</option>
                  <option value="0">{formatWeekStart(0)}</option>
                </Select>
              </FormField>

              <FormField
                label="Time zone"
                htmlFor="timezone"
                error={errors.timezone}
                hint="Today, overdue tasks and streaks use this time zone."
                className="sm:col-span-2"
              >
                <Input
                  id="timezone"
                  name="timezone"
                  list="timezone-options"
                  value={form.timezone}
                  onChange={(event) =>
                    updateField('timezone', event.target.value)
                  }
                  invalid={Boolean(errors.timezone)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <datalist id="timezone-options">
                  {timezones.map((zone) => (
                    <option key={zone} value={zone} />
                  ))}
                </datalist>
              </FormField>
            </div>
          </SettingsSection>

          <CardFooter className="justify-between bg-surface-muted/35">
            <p className="text-xs leading-5 text-muted">
              {dirty
                ? 'Review your changes, then save them to the local database.'
                : 'Your preferences are up to date.'}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={!dirty || saving}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={saving}
                disabled={!dirty}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save settings
              </Button>
            </div>
          </CardFooter>
        </Card>
      </form>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-muted" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-muted" aria-hidden="true" />
              )}
              <CardTitle>Appearance</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-4 rounded-control border border-line px-3.5 py-3">
              <div>
                <p className="text-sm font-medium text-ink">
                  {theme === 'dark' ? 'Dark theme' : 'Light theme'}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-muted">
                  {theme === 'dark'
                    ? 'Twilight tones with soft lavender and warm peach accents.'
                    : 'Clean, warm and built for long working sessions.'}
                </p>
              </div>
              <Badge variant="success">Active</Badge>
            </div>
            <p className="mt-3 text-xs leading-5 text-faint">
              Theme preferences are saved to your local storage.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-muted" aria-hidden="true" />
              <CardTitle>Local storage</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-4 rounded-control border border-line px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">SQLite database</p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  Private to this computer · outside OneDrive
                </p>
              </div>
              {health.loading ? (
                <Badge variant="neutral">Checking</Badge>
              ) : health.error ? (
                <Badge variant="danger">Unavailable</Badge>
              ) : (
                <Badge variant="success">Connected</Badge>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-faint">
              <span>
                {health.data
                  ? `API v${health.data.version} · database ${health.data.database}`
                  : health.error
                    ? health.error.message
                    : 'Verifying the local API…'}
              </span>
              {health.error ? (
                <button
                  type="button"
                  onClick={health.refetch}
                  className="font-medium text-accent hover:underline"
                >
                  Retry
                </button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-start gap-2.5 rounded-control border border-line bg-surface-raised px-4 py-3 text-xs leading-5 text-muted">
        <CalendarRange className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
        <p>
          Week start and time zone affect calendar grouping, overdue tasks and
          habit streaks. They do not move or rewrite your existing records.
        </p>
      </div>
    </div>
  );
}
