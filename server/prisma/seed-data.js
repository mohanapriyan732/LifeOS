import { env } from '../src/config/env.js';
import {
  DEFAULT_CURRENCY,
  DEFAULT_DASHBOARD_SECTIONS,
  DEFAULT_WEEK_STARTS_ON,
} from '../src/constants/settings.js';

const DEFAULT_CATEGORIES = [
  { type: 'TASK', name: 'Personal', color: '#64748b' },
  { type: 'TASK', name: 'Work', color: '#0f766e' },
  { type: 'TASK', name: 'Study', color: '#2563eb' },
  { type: 'TASK', name: 'Health', color: '#b45309' },
  { type: 'TRANSACTION', name: 'Food', color: '#b45309' },
  { type: 'TRANSACTION', name: 'Rent', color: '#475569' },
  { type: 'TRANSACTION', name: 'Transport', color: '#0f766e' },
  { type: 'TRANSACTION', name: 'Utilities', color: '#2563eb' },
  { type: 'TRANSACTION', name: 'Shopping', color: '#be123c' },
  { type: 'TRANSACTION', name: 'Salary', color: '#2f6b46' },
  { type: 'TRANSACTION', name: 'Freelance', color: '#4338ca' },
  { type: 'TRANSACTION', name: 'Other', color: '#64748b' },
  { type: 'NOTE', name: 'Personal', color: '#64748b' },
  { type: 'NOTE', name: 'Ideas', color: '#0f766e' },
  { type: 'NOTE', name: 'Reference', color: '#475569' },
  { type: 'GOAL', name: 'Health', color: '#b45309' },
  { type: 'GOAL', name: 'Career', color: '#2563eb' },
  { type: 'GOAL', name: 'Learning', color: '#0f766e' },
  { type: 'GOAL', name: 'Finance', color: '#4338ca' },
  { type: 'PROJECT', name: 'Personal', color: '#64748b' },
  { type: 'PROJECT', name: 'Academic', color: '#2563eb' },
  { type: 'PROJECT', name: 'Freelance', color: '#0f766e' },
];

function systemTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Creates the local account, its settings and default categories.
 * It is idempotent and deliberately does not create demo tasks or transactions.
 */
export async function seedDatabase(prisma) {
  const user = await prisma.user.upsert({
    where: { email: env.LOCAL_USER_EMAIL },
    update: {},
    create: {
      email: env.LOCAL_USER_EMAIL,
      name: env.LOCAL_USER_NAME,
    },
  });

  await prisma.applicationSettings.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      timezone: systemTimezone(),
      currency: DEFAULT_CURRENCY,
      weekStartsOn: DEFAULT_WEEK_STARTS_ON,
      theme: 'light',
      dashboardSections: JSON.stringify(DEFAULT_DASHBOARD_SECTIONS),
    },
  });

  for (const category of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: {
        userId_type_name: {
          userId: user.id,
          type: category.type,
          name: category.name,
        },
      },
      update: {},
      create: {
        userId: user.id,
        ...category,
      },
    });
  }

  return {
    user,
    categoryCount: DEFAULT_CATEGORIES.length,
  };
}
