import { describe, expect, it } from 'vitest';
import {
  currencyLabel,
  formatCurrency,
  formatDateLong,
  formatWeekStart,
  getGreeting,
  getInitials,
} from '../lib/format.js';

describe('getGreeting', () => {
  it('uses morning, afternoon and evening boundaries', () => {
    expect(
      getGreeting('Ada Lovelace', 'UTC', new Date('2026-12-03T08:59:00Z')),
    ).toBe('Good morning, Ada');
    expect(
      getGreeting('Ada Lovelace', 'UTC', new Date('2026-12-03T12:00:00Z')),
    ).toBe('Good afternoon, Ada');
    expect(
      getGreeting('Ada Lovelace', 'UTC', new Date('2026-12-03T18:00:00Z')),
    ).toBe('Good evening, Ada');
  });

  it('handles a missing name without leaving stray punctuation', () => {
    expect(getGreeting('', 'UTC', new Date('2026-12-03T08:00:00Z'))).toBe(
      'Good morning',
    );
  });

  it('uses the supplied time zone for the local hour', () => {
    expect(
      getGreeting('Abina', 'Asia/Kolkata', new Date('2026-12-03T16:00:00Z')),
    ).toBe('Good evening, Abina');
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
