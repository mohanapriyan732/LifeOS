import { useEffect, useRef, useState } from 'react';

export function SleepingCatIllustration() {
  return (
    <svg
      className="dashboard-cat-illustration"
      viewBox="0 0 180 138"
      role="img"
      aria-label="A sleeping cat resting on a stack of books"
    >
      <defs>
        <radialGradient id="dashboard-cat-glow">
          <stop offset="0" stopColor="#ccbeff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ccbeff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dashboard-cat-book" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#ccbeff" />
          <stop offset="1" stopColor="#806bbd" />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="111" rx="72" ry="24" fill="url(#dashboard-cat-glow)" />
      <ellipse cx="91" cy="119" rx="45" ry="5" fill="#100c1c" opacity="0.45" />

      <g stroke="#d8cdff" strokeOpacity="0.48" strokeWidth="1">
        <path d="M37 106h103a4 4 0 0 1 4 4v7H34v-7a4 4 0 0 1 3-4Z" fill="#302747" />
        <path d="M42 92h96a4 4 0 0 1 4 4v10H38V96a4 4 0 0 1 4-4Z" fill="#3b3059" />
        <path d="M49 78h84a4 4 0 0 1 4 4v10H45V82a4 4 0 0 1 4-4Z" fill="url(#dashboard-cat-book)" />
      </g>
      <path d="M53 82v8m-8 7h94m-101 12h103" stroke="#fbb88b" strokeOpacity="0.65" strokeWidth="1.5" />

      <path
        d="M116 69c13 2 21 13 17 24-3 9-14 12-23 8-7-3-10-10-8-16 2-6 8-9 13-7 4 2 5 7 2 10"
        fill="none"
        stroke="#fbb88b"
        strokeLinecap="round"
        strokeWidth="8"
      />
      <ellipse cx="86" cy="71" rx="34" ry="24" fill="#f3d9c8" />
      <path d="M71 81c8 7 21 8 31 2" fill="none" stroke="#dd9d72" strokeLinecap="round" strokeWidth="3" />
      <path d="M55 59 59 39l17 12m-5 5 12-22 12 23" fill="#fbb88b" stroke="#dd9d72" strokeLinejoin="round" strokeWidth="2" />
      <path d="m60 52 2-8 8 6m5 3 6-12 6 12" fill="#e8956b" />
      <ellipse cx="75" cy="59" rx="22" ry="18" fill="#f3d9c8" />
      <path d="M66 60q4 4 8 0m7 0q4 4 8 0" fill="none" stroke="#4b3c58" strokeLinecap="round" strokeWidth="1.8" />
      <path d="m76 65 4 2 4-2-4-3Z" fill="#b16c72" />
      <path d="M79 67q-5 4-9 1m10-1q4 4 8 1" fill="none" stroke="#4b3c58" strokeLinecap="round" strokeWidth="1.2" />
      <ellipse cx="95" cy="88" rx="10" ry="5" fill="#f8e6d9" />

      <path d="M27 48 29 53l5 2-5 2-2 5-2-5-5-2 5-2Zm122 9 1.5 3.5L154 62l-3.5 1.5L149 67l-1.5-3.5L144 62l3.5-1.5Z" fill="#fbb88b" opacity="0.85" />
      <circle cx="43" cy="66" r="1.4" fill="#ccbeff" />
      <circle cx="137" cy="43" r="1.2" fill="#ccbeff" />
    </svg>
  );
}

export function DashboardFox({
  completedCount,
  completedHabits,
  activeHabits,
  openTasks,
  taskCount,
}) {
  const previousCompleted = useRef(completedCount);
  const [animationKey, setAnimationKey] = useState(0);
  const allDone =
    (activeHabits > 0 || taskCount > 0) &&
    completedHabits >= activeHabits &&
    openTasks === 0;

  useEffect(() => {
    if (completedCount > previousCompleted.current) {
      setAnimationKey((current) => current + 1);
    }
    previousCompleted.current = completedCount;
  }, [completedCount]);

  const statusTitle = allDone
    ? 'All caught up'
    : completedCount > 0
      ? 'Glowing brighter'
      : 'Spirit companion';
  const statusDescription = allDone
    ? 'Everything due is complete. Rest a little.'
    : completedCount > 0
      ? `${completedCount} small wins today — keep going.`
      : 'Complete a task or habit to brighten its day.';

  return (
    <footer className="dashboard-companion">
      <div className="min-w-0 pb-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
          {statusTitle}
        </p>
        <p className="mt-1 max-w-xs text-xs leading-5 text-muted" aria-live="polite">
          {statusDescription}
        </p>
      </div>
      <button
        type="button"
        className="dashboard-fox-button"
        aria-label="Give your spirit companion a little hop"
        title="Give your spirit companion a little hop"
        onClick={() => setAnimationKey((current) => current + 1)}
      >
        <svg
          key={animationKey}
          className={
            animationKey > 0
              ? 'dashboard-fox dashboard-fox--hop'
              : 'dashboard-fox'
          }
          viewBox="0 0 96 96"
          aria-hidden="true"
        >
          <ellipse cx="48" cy="84" rx="25" ry="4" fill="#100c1c" opacity="0.65" />
          {allDone ? (
            <g>
              <path d="M22 73 36 54h29l12 20-12 8H32Z" fill="#fbb88b" />
              <path d="m55 75 23-8-7-13-19 10Z" fill="#e8956b" />
              <path d="M23 63 36 52l19 5-8 17H31Z" fill="#ffd9c2" />
              <path d="M30 60 26 44l13 8m5 3 8-13 5 16" fill="#fbb88b" stroke="#dd9d72" strokeLinejoin="round" strokeWidth="2" />
              <path d="M31 64q4 4 8 0m5 1q4 4 8 0" fill="none" stroke="#35273e" strokeLinecap="round" strokeWidth="1.8" />
              <path d="M40 70h5l-2.5 3Z" fill="#35273e" />
              <g className="dashboard-fox__zzz" fill="#ccbeff" fontFamily="monospace">
                <text x="60" y="39" fontSize="12">Z</text>
                <text x="70" y="29" fontSize="9">z</text>
              </g>
              <path d="m21 38 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Zm57 6 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#fbb88b" />
            </g>
          ) : (
            <g className="dashboard-fox__idle">
              <polygon points="57,72 83,59 75,45 58,61" fill="#e8956b" />
              <polygon points="83,59 75,45 86,43" fill="#e7dff6" />
              <polygon points="57,72 75,67 83,59" fill="#a26a43" opacity="0.7" />
              <polygon points="34,55 62,55 66,80 30,80" fill="#fbb88b" />
              <polygon points="48,55 62,55 66,80 48,80" fill="#dd9d72" />
              <polygon points="40,57 56,57 48,76" fill="#ffd9c2" />
              <g className="dashboard-fox__ears">
                <polygon points="28,37 22,13 42,29" fill="#dd9d72" />
                <polygon points="68,37 74,13 54,29" fill="#fbb88b" />
              </g>
              <polygon points="26,35 48,27 70,35 62,54 48,60 34,54" fill="#fbb88b" />
              <polygon points="48,27 70,35 62,54 48,60" fill="#e8956b" />
              <polygon points="26,35 34,54 48,60 40,46" fill="#ffd9c2" />
              <polygon points="70,35 62,54 48,60 56,46" fill="#e7dff6" opacity="0.9" />
              <circle cx="39" cy="44" r="3.1" fill="#151121" />
              <circle cx="57" cy="44" r="3.1" fill="#151121" />
              <circle cx="40" cy="43" r="1.2" fill="#e7dff6" />
              <circle cx="58" cy="43" r="1.2" fill="#e7dff6" />
              <polygon points="45,55 51,55 48,59" fill="#35273e" />
            </g>
          )}
        </svg>
      </button>
    </footer>
  );
}
