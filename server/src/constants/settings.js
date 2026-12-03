export const DASHBOARD_SECTION_KEYS = [
  'todayTasks',
  'upcomingDeadlines',
  'activeProjects',
  'habitProgress',
  'studyProgress',
  'financeOverview',
];

export const DEFAULT_DASHBOARD_SECTIONS = Object.fromEntries(
  DASHBOARD_SECTION_KEYS.map((key) => [key, true]),
);

export const DEFAULT_CURRENCY = 'USD';
export const DEFAULT_WEEK_STARTS_ON = 1;
