import dayjs from 'dayjs';

export function todayIso() {
  return dayjs().format('YYYY-MM-DD');
}

export function formatDate(value, fallback = 'No date') {
  if (!value) return fallback;
  const date = dayjs(value);
  return date.isValid() ? date.format('MMM D, YYYY') : fallback;
}

export function formatDateShort(value, fallback = 'No date') {
  if (!value) return fallback;
  const date = dayjs(value);
  return date.isValid() ? date.format('MMM D') : fallback;
}

export function formatDateWeekday(value, fallback = 'No date') {
  if (!value) return fallback;
  const date = dayjs(value);
  return date.isValid() ? date.format('ddd, MMM D') : fallback;
}

export function relativeDay(value, today = todayIso()) {
  if (!value) return null;
  const diff = dayjs(value).diff(dayjs(today), 'day');
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff < 0) return `${Math.abs(diff)} days overdue`;
  return `In ${diff} days`;
}

export function isPast(value, today = todayIso()) {
  return Boolean(value) && dayjs(value).isBefore(dayjs(today), 'day');
}

export function monthKey(value = new Date()) {
  return dayjs(value).format('YYYY-MM');
}

export function monthBounds(value) {
  const date = dayjs(`${value}-01`);
  return {
    from: date.startOf('month').format('YYYY-MM-DD'),
    to: date.endOf('month').format('YYYY-MM-DD'),
  };
}

export function addMonths(value, amount) {
  return dayjs(`${value}-01`).add(amount, 'month').format('YYYY-MM');
}

export function formatMonth(value) {
  return dayjs(`${value}-01`).format('MMMM YYYY');
}

export function formatMinutes(total) {
  const minutes = Math.max(0, Math.round(Number(total) || 0));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}
