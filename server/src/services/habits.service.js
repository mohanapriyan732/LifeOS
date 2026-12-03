import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import {
  addDaysOnly,
  parseDateOnly,
  recentDates,
  startOfWeek,
  toDateOnly,
} from '../utils/dates.js';
import { getUserContext } from './userContext.service.js';

const LOOKBACK_DAYS = 120;

function hasDate(dates, date) {
  return dates.includes(date);
}

function dailyStreak(dates, today) {
  let cursor = today;
  if (!hasDate(dates, cursor)) cursor = addDaysOnly(cursor, -1);
  let streak = 0;
  while (hasDate(dates, cursor)) {
    streak += 1;
    cursor = addDaysOnly(cursor, -1);
  }
  return streak;
}

function weeklyStreak(dates, today, target, weekStartsOn) {
  let week = startOfWeek(today, weekStartsOn);
  const countWeek = (start) => {
    const end = addDaysOnly(start, 6);
    return dates.filter((date) => date >= start && date <= end).length;
  };

  if (countWeek(week) < target) week = addDaysOnly(week, -7);
  let streak = 0;
  while (countWeek(week) >= target) {
    streak += 1;
    week = addDaysOnly(week, -7);
  }
  return streak;
}

function serializeHabit(habit, context, dates) {
  const weekDates = recentDates(7, context.today);
  const weeklyCount = dates.filter(
    (date) => date >= context.weekStart && date <= context.weekEnd,
  ).length;
  const todayDone = hasDate(dates, context.today);

  return {
    id: habit.id,
    name: habit.name,
    description: habit.description,
    frequency: habit.frequency,
    weeklyTarget: habit.weeklyTarget,
    color: habit.color,
    archived: Boolean(habit.archivedAt),
    archivedAt: habit.archivedAt,
    todayDone,
    weeklyCount,
    weekProgress: Math.min(
      100,
      Math.round((weeklyCount / Math.max(1, habit.weeklyTarget)) * 100),
    ),
    currentStreak:
      habit.frequency === 'DAILY'
        ? dailyStreak(dates, context.today)
        : weeklyStreak(
            dates,
            context.today,
            habit.weeklyTarget,
            context.weekStartsOn,
          ),
    last7: weekDates.map((date) => ({ date, done: hasDate(dates, date) })),
    completionCount: dates.length,
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
  };
}

export async function listHabits(userId, { includeArchived = false } = {}) {
  const context = await getUserContext(userId);
  const since = parseDateOnly(addDaysOnly(context.today, -LOOKBACK_DAYS));
  const habits = await prisma.habit.findMany({
    where: { userId, ...(includeArchived ? {} : { archivedAt: null }) },
    include: {
      completions: {
        where: { completedOn: { gte: since } },
        select: { completedOn: true },
        orderBy: { completedOn: 'desc' },
      },
    },
    orderBy: [{ archivedAt: 'asc' }, { createdAt: 'asc' }],
  });

  return habits.map((habit) => {
    const dates = habit.completions
      .map((completion) => toDateOnly(completion.completedOn))
      .sort();
    return serializeHabit(habit, context, dates);
  });
}

export async function habitSummary(userId) {
  const context = await getUserContext(userId);
  const habits = await listHabits(userId);
  const active = habits.filter((habit) => !habit.archived);
  const completedToday = active.filter((habit) => habit.todayDone).length;
  const weeklyTargetTotal = active.reduce(
    (sum, habit) => sum + habit.weeklyTarget,
    0,
  );
  const weeklyDone = active.reduce(
    (sum, habit) => sum + Math.min(habit.weeklyCount, habit.weeklyTarget),
    0,
  );
  return {
    activeCount: active.length,
    completedToday,
    completionRate:
      active.length > 0 ? Math.round((completedToday / active.length) * 100) : 0,
    weeklyConsistency:
      weeklyTargetTotal > 0
        ? Math.round((weeklyDone / weeklyTargetTotal) * 100)
        : 0,
    bestStreak: active.reduce(
      (best, habit) => Math.max(best, habit.currentStreak),
      0,
    ),
    today: context.today,
    weekStart: context.weekStart,
    weekEnd: context.weekEnd,
  };
}

export async function createHabit(userId, input) {
  const habit = await prisma.habit.create({
    data: {
      userId,
      name: input.name,
      description: input.description ?? null,
      frequency: input.frequency,
      weeklyTarget: input.weeklyTarget,
      color: input.color,
    },
  });
  const context = await getUserContext(userId);
  return serializeHabit(habit, context, []);
}

export async function updateHabit(userId, habitId, input) {
  const existing = await prisma.habit.findFirst({
    where: { id: habitId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That habit could not be found.');
  }

  const data = {};
  for (const key of [
    'name',
    'description',
    'frequency',
    'weeklyTarget',
    'color',
  ]) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.archived !== undefined) {
    data.archivedAt = input.archived ? existing.archivedAt ?? new Date() : null;
  }

  const habit = await prisma.habit.update({ where: { id: habitId }, data });
  const completions = await prisma.habitCompletion.findMany({
    where: { habitId },
    select: { completedOn: true },
    orderBy: { completedOn: 'desc' },
  });
  const context = await getUserContext(userId);
  return serializeHabit(
    habit,
    context,
    completions.map((completion) => toDateOnly(completion.completedOn)).sort(),
  );
}

export async function deleteHabit(userId, habitId) {
  const result = await prisma.habit.deleteMany({
    where: { id: habitId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That habit could not be found.');
  }
}

export async function toggleHabit(userId, habitId, { date } = {}) {
  const context = await getUserContext(userId);
  const target = date ?? context.today;
  if (!parseDateOnly(target)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid date.');
  }
  if (target > context.today) {
    throw new AppError(422, 'FUTURE_DATE', 'You cannot complete a future day.');
  }

  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId },
  });
  if (!habit) {
    throw new AppError(404, 'NOT_FOUND', 'That habit could not be found.');
  }

  const completionDate = parseDateOnly(target);
  const existing = await prisma.habitCompletion.findUnique({
    where: {
      habitId_completedOn: { habitId, completedOn: completionDate },
    },
  });

  if (existing) {
    await prisma.habitCompletion.delete({ where: { id: existing.id } });
    return { completed: false, date: target };
  }

  await prisma.habitCompletion.create({
    data: {
      habitId,
      userId,
      completedOn: completionDate,
    },
  });
  return { completed: true, date: target };
}
