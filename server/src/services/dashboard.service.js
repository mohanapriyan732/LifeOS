import { prisma } from '../db/prisma.js';
import { addDaysOnly, dateOnlyInTimezone, parseDateOnly } from '../utils/dates.js';
import { getCalendar } from './calendar.service.js';
import { financeSummary } from './finance.service.js';
import { listGoals } from './goals.service.js';
import { habitSummary, listHabits } from './habits.service.js';
import { listNotes } from './notes.service.js';
import { listProjects } from './projects.service.js';
import { studySummary } from './study.service.js';
import { listTasks, taskSummary } from './tasks.service.js';
import { getUserContext } from './userContext.service.js';

export async function getDashboard(userId) {
  const context = await getUserContext(userId);
  const nextWeek = addDaysOnly(context.today, 7);

  const [
    todayTasks,
    tasks,
    projects,
    goals,
    habits,
    habitsOverview,
    study,
    finance,
    notes,
    calendar,
    completedCandidates,
  ] = await Promise.all([
    listTasks(userId, { view: 'today' }),
    taskSummary(userId),
    listProjects(userId, { status: 'ACTIVE' }),
    listGoals(userId, { status: 'ACTIVE' }),
    listHabits(userId),
    habitSummary(userId),
    studySummary(userId),
    financeSummary(userId),
    listNotes(userId),
    getCalendar(userId, { from: context.today, to: nextWeek }),
    prisma.task.findMany({
      where: {
        userId,
        status: 'COMPLETED',
        completedAt: { gte: parseDateOnly(addDaysOnly(context.today, -2)) },
      },
      include: {
        category: { select: { id: true, name: true, color: true } },
        project: { select: { id: true, name: true } },
      },
    }),
  ]);

  const completedToday = completedCandidates.filter(
    (task) =>
      task.completedAt &&
      dateOnlyInTimezone(task.completedAt, context.timezone) === context.today,
  ).length;

  const activeHabits = habits.filter((habit) => !habit.archived);

  return {
    context: {
      today: context.today,
      weekStart: context.weekStart,
      weekEnd: context.weekEnd,
      timezone: context.timezone,
      currency: context.settings?.currency ?? 'USD',
    },
    tasks: {
      today: todayTasks.slice(0, 8),
      todayCount: tasks.today,
      overdueCount: tasks.overdue,
      upcomingCount: tasks.upcoming,
      openCount: tasks.open,
      completedToday,
    },
    deadlines: calendar.items.slice(0, 8),
    projects: projects.slice(0, 3),
    projectCount: projects.length,
    goals: goals.slice(0, 3),
    goalCount: goals.length,
    habits: activeHabits.slice(0, 5),
    habitsOverview,
    study,
    finance: {
      range: finance.range,
      incomeCents: finance.incomeCents,
      expenseCents: finance.expenseCents,
      balanceCents: finance.balanceCents,
      savingsSavedCents: finance.savingsSavedCents,
      savingsTargetCents: finance.savingsTargetCents,
      savingsGoalCount: finance.savingsGoals.length,
    },
    notes: {
      count: notes.length,
      recent: notes.slice(0, 3),
    },
    completedToday,
    todayTasks: todayTasks.slice(0, 8),
  };
}
