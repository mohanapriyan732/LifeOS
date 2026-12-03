export const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function toDateOnly(date) {
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}

export function parseDateOnly(value) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isValidDateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;
  const date = parseDateOnly(value);
  return Boolean(date) && toDateOnly(date) === value;
}

export function todayInTimezone(timeZone = 'UTC', now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return toDateOnly(now);
  }
}

export function dateOnlyInTimezone(value, timeZone = 'UTC') {
  return todayInTimezone(timeZone, value instanceof Date ? value : new Date(value));
}

export function addDays(value, days) {
  const date =
    value instanceof Date ? new Date(value) : parseDateOnly(value) ?? new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

export function addDaysOnly(value, days) {
  return toDateOnly(addDays(value, days));
}

export function startOfWeek(value, weekStartsOn = 1) {
  const date =
    value instanceof Date
      ? new Date(
          Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()),
        )
      : parseDateOnly(value) ?? new Date();
  const day = date.getUTCDay();
  const diff = (day - weekStartsOn + 7) % 7;
  return addDaysOnly(date, -diff);
}

export function endOfWeek(value, weekStartsOn = 1) {
  return addDaysOnly(startOfWeek(value, weekStartsOn), 6);
}

export function monthRange(value) {
  const date =
    value instanceof Date ? value : parseDateOnly(`${String(value).slice(0, 7)}-01`);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1));
  const end = new Date(Date.UTC(year, month + 1, 0));
  return { from: toDateOnly(start), to: toDateOnly(end) };
}

export function recentDates(count, endDate) {
  return Array.from({ length: count }, (_, index) =>
    addDaysOnly(endDate, index - (count - 1)),
  );
}

export function formatMonthKey(value) {
  return String(value).slice(0, 7);
}

export function lastNMonths(count, today) {
  const [year, month] = today.split('-').map(Number);
  const months = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    months.push(date.toISOString().slice(0, 7));
  }
  return months;
}
