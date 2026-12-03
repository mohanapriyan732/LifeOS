import { prisma } from '../db/prisma.js';
import {
  addDaysOnly,
  monthRange,
  startOfWeek,
  todayInTimezone,
} from '../utils/dates.js';

export async function getUserContext(userId) {
  const settings = await prisma.applicationSettings.findUnique({
    where: { userId },
  });

  const timezone = settings?.timezone || 'UTC';
  const weekStartsOn = settings?.weekStartsOn ?? 1;
  const today = todayInTimezone(timezone);
  const weekStart = startOfWeek(today, weekStartsOn);
  const month = monthRange(today);

  return {
    settings,
    timezone,
    weekStartsOn,
    today,
    weekStart,
    weekEnd: addDaysOnly(weekStart, 6),
    month,
  };
}
