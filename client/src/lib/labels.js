export const TASK_PRIORITIES = [
  { value: 'LOW', label: 'Low', tone: 'neutral' },
  { value: 'MEDIUM', label: 'Medium', tone: 'info' },
  { value: 'HIGH', label: 'High', tone: 'danger' },
];

export const TASK_STATUSES = [
  { value: 'TODO', label: 'To do', tone: 'neutral' },
  { value: 'IN_PROGRESS', label: 'In progress', tone: 'info' },
  { value: 'COMPLETED', label: 'Completed', tone: 'success' },
];

export const PROJECT_STATUSES = [
  { value: 'PLANNED', label: 'Planned', tone: 'neutral' },
  { value: 'ACTIVE', label: 'Active', tone: 'accent' },
  { value: 'ON_HOLD', label: 'On hold', tone: 'warning' },
  { value: 'COMPLETED', label: 'Completed', tone: 'success' },
  { value: 'ARCHIVED', label: 'Archived', tone: 'neutral' },
];

export const GOAL_STATUSES = [
  { value: 'ACTIVE', label: 'Active', tone: 'accent' },
  { value: 'COMPLETED', label: 'Completed', tone: 'success' },
  { value: 'ARCHIVED', label: 'Archived', tone: 'neutral' },
];

export const TRANSACTION_TYPES = [
  { value: 'INCOME', label: 'Income', tone: 'success' },
  { value: 'EXPENSE', label: 'Expense', tone: 'danger' },
];

export const HABIT_FREQUENCIES = [
  { value: 'DAILY', label: 'Daily', tone: 'accent' },
  { value: 'WEEKLY', label: 'Weekly', tone: 'info' },
];

export const CALENDAR_TYPES = {
  task: { label: 'Task', tone: 'info' },
  project: { label: 'Project', tone: 'accent' },
  goal: { label: 'Goal', tone: 'warning' },
  exam: { label: 'Exam', tone: 'danger' },
  milestone: { label: 'Milestone', tone: 'neutral' },
};

export function optionFor(options, value) {
  return options.find((option) => option.value === value) ?? options[0];
}

export function statusLabel(options, value) {
  return optionFor(options, value).label;
}

export function statusTone(options, value) {
  return optionFor(options, value).tone;
}
