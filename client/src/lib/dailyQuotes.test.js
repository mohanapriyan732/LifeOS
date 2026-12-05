import { describe, expect, it } from 'vitest';
import { DAILY_QUOTES, getDailyQuoteIndex } from './dailyQuotes.js';

describe('daily inspiration quotes', () => {
  it('provides at least 30 distinct quotes', () => {
    expect(DAILY_QUOTES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(DAILY_QUOTES).size).toBe(DAILY_QUOTES.length);
  });

  it('keeps the same quote throughout a local calendar day', () => {
    const morning = new Date(2026, 3, 7, 1, 0);
    const evening = new Date(2026, 3, 7, 23, 59);

    expect(getDailyQuoteIndex(morning)).toBe(getDailyQuoteIndex(evening));
  });

  it('changes the daily quote on the next local calendar day', () => {
    const today = new Date(2026, 3, 7, 23, 59);
    const tomorrow = new Date(2026, 3, 8, 0, 1);

    expect(getDailyQuoteIndex(tomorrow)).not.toBe(getDailyQuoteIndex(today));
  });
});
