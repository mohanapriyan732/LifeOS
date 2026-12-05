import { Flower2, RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../ui/Button.jsx';
import { DAILY_QUOTES, getDailyQuoteIndex } from '../../lib/dailyQuotes.js';

export function DailyQuote() {
  const [today, setToday] = useState(() => new Date());
  const [previewIndex, setPreviewIndex] = useState(null);
  const dailyDate = today.toDateString();
  const dailyIndex = getDailyQuoteIndex(today);
  const activeIndex = previewIndex ?? dailyIndex;

  useEffect(() => {
    const now = new Date();
    const nextDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    const timeout = setTimeout(
      () => setToday(new Date()),
      nextDay.getTime() - now.getTime() + 50,
    );

    return () => clearTimeout(timeout);
  }, [today]);

  useEffect(() => {
    setPreviewIndex(null);
  }, [dailyDate]);

  return (
    <section
      aria-label="Daily inspiration"
      className="daily-quote order-3 flex min-w-0 basis-full items-center gap-2.5 rounded-xl border border-line/80 bg-surface-raised/80 px-3 py-1.5 shadow-sm sm:order-none sm:mx-5 sm:max-w-2xl sm:flex-1 sm:rounded-full sm:px-4"
    >
      <Flower2
        className="h-4 w-4 shrink-0 text-warning-600"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-warning-600">
          A little inspiration
        </p>
        <p
          key={activeIndex}
          data-testid="daily-quote-text"
          className="daily-quote__text line-clamp-2 font-serif text-[12px] leading-snug text-ink sm:line-clamp-1 sm:text-[13px]"
          aria-live="polite"
          aria-atomic="true"
        >
          {DAILY_QUOTES[activeIndex]}
        </p>
      </div>
      <span className="daily-quote__sparkle" aria-hidden="true">
        <Sparkles className="h-3.5 w-3.5" />
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0 rounded-full text-warning-600 hover:bg-warning-50 hover:text-warning-700"
        aria-label="Show another quote"
        title="Show another quote"
        onClick={() => {
          setPreviewIndex(
            (current) => ((current ?? dailyIndex) + 1) % DAILY_QUOTES.length,
          );
        }}
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </section>
  );
}
