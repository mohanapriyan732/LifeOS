import { prisma } from '../db/prisma.js';
import {
  DEFAULT_CURRENCY,
  DEFAULT_DASHBOARD_SECTIONS,
  DEFAULT_WEEK_STARTS_ON,
} from '../constants/settings.js';
import { AppError } from '../utils/AppError.js';

function systemTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

function parseDashboardSections(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_DASHBOARD_SECTIONS };
    }
    return { ...DEFAULT_DASHBOARD_SECTIONS, ...parsed };
  } catch {
    return { ...DEFAULT_DASHBOARD_SECTIONS };
  }
}

function serializeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function serializeSettings(settings) {
  return {
    id: settings.id,
    timezone: settings.timezone,
    currency: settings.currency,
    weekStartsOn: settings.weekStartsOn,
    theme: settings.theme,
    dashboardSections: parseDashboardSections(settings.dashboardSections),
    updatedAt: settings.updatedAt,
  };
}

async function ensureSettings(userId) {
  return prisma.applicationSettings.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      timezone: systemTimezone(),
      currency: DEFAULT_CURRENCY,
      weekStartsOn: DEFAULT_WEEK_STARTS_ON,
      theme: 'light',
      dashboardSections: JSON.stringify(DEFAULT_DASHBOARD_SECTIONS),
    },
  });
}

export async function getSettingsForUser(userId) {
  const [user, settings] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    ensureSettings(userId),
  ]);

  if (!user) {
    throw new AppError(404, 'NOT_FOUND', 'The local account could not be found.');
  }

  return {
    user: serializeUser(user),
    settings: serializeSettings(settings),
  };
}

export async function updateSettingsForUser(userId, input) {
  const current = await ensureSettings(userId);

  const settingsChanges = {};
  if (input.currency !== undefined) settingsChanges.currency = input.currency;
  if (input.timezone !== undefined) settingsChanges.timezone = input.timezone;
  if (input.weekStartsOn !== undefined) {
    settingsChanges.weekStartsOn = input.weekStartsOn;
  }
  if (input.dashboardSections !== undefined) {
    settingsChanges.dashboardSections = JSON.stringify({
      ...parseDashboardSections(current.dashboardSections),
      ...input.dashboardSections,
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    let user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'The local account could not be found.');
    }

    if (input.displayName !== undefined) {
      user = await tx.user.update({
        where: { id: userId },
        data: { name: input.displayName },
      });
    }

    const settings =
      Object.keys(settingsChanges).length > 0
        ? await tx.applicationSettings.update({
            where: { userId },
            data: settingsChanges,
          })
        : current;

    return { user, settings };
  });

  return {
    user: serializeUser(result.user),
    settings: serializeSettings(result.settings),
  };
}
