import { describe, expect, it } from 'vitest';
import {
  currencyLabel,
  formatCurrency,
  formatDateLong,
  formatWeekStart,
  getInitials,
  getWelcomeMessage,
} from '../lib/format.js';

describe('getWelcomeMessage', () => {
  it('uses the first name in a time-independent welcome', () => {
    expect(getWelcomeMessage('Ada Lovelace')).toBe('Welcome back, Ada');
  });

  it('handles a missing name without leaving stray punctuation', () => {
    expect(getWelcomeMessage('')).toBe('Welcome back');
  });
});

describe('getInitials', () => {
  it('uses up to two initials', () => {
    expect(getInitials('Abina Shirin')).toBe('AS');
    expect(getInitials('Madonna')).toBe('M');
    expect(getInitials('  ')).toBe('?');
  });
});

describe('currency and dates', () => {
  it('formats whole and fractional amounts without floating point loss', () => {
    const formatted = formatCurrency(1250.5, 'USD', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    expect(formatted).toContain('1,250.50');
  });

  it('labels currencies and week starts', () => {
    expect(currencyLabel('USD')).toContain('USD');
    expect(formatWeekStart(1)).toBe('Monday');
    expect(formatWeekStart(0)).toBe('Sunday');
  });

  it('formats a long date in the requested time zone', () => {
    const label = formatDateLong('2026-12-03T23:30:00Z', 'Asia/Kolkata');
    expect(label).toContain('December');
    expect(label).toContain('4');
  });
});
