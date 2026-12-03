import dayjs from 'dayjs';

const CURRENCY_FALLBACK = 'USD';

export function formatCurrency(amount, currency = CURRENCY_FALLBACK, options = {}) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      ...options,
    }).format(Number(amount) || 0);
  } catch {
    return `${currency} ${Number(amount || 0).toFixed(2)}`;
  }
}

export function formatCompactCurrency(amount, currency = CURRENCY_FALLBACK) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(Number(amount) || 0);
  } catch {
    return formatCurrency(amount, currency);
  }
}

export function amountToCents(value) {
  const normalized = String(value ?? '')
    .replace(/,/g, '')
    .trim();
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ''] = normalized.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function centsToAmount(cents) {
  return ((Number(cents) || 0) / 100).toFixed(2);
}

export function formatDateLong(value, timeZone) {
  const date = value ? new Date(value) : new Date();
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return dayjs(date).format('dddd, MMMM D, YYYY');
  }
}

export function getGreeting(name, timeZone, now = new Date()) {
  let hour = now.getHours();
  if (timeZone) {
    try {
      hour = Number(
        new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          hour12: false,
          timeZone,
        }).format(now),
      );
    } catch {
      hour = now.getHours();
    }
  }

  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = (name || '').trim().split(/\s+/)[0];
  return firstName ? `${part}, ${firstName}` : part;
}

export function getInitials(name) {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length === 0) return '?';
  return parts.map((part) => part[0].toUpperCase()).join('');
}

export function formatWeekStart(value) {
  return Number(value) === 0 ? 'Sunday' : 'Monday';
}

export function currencyLabel(code) {
  try {
    const display = new Intl.DisplayNames(['en'], { type: 'currency' }).of(code);
    return display ? `${code} — ${display}` : code;
  } catch {
    return code;
  }
}
