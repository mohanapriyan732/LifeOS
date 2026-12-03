import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import { parseDateOnly, toDateOnly } from '../utils/dates.js';
import { assertCategory, assertProject } from './access.service.js';
import { getUserContext } from './userContext.service.js';

const taskInclude = {
  category: { select: { id: true, name: true, color: true } },
  project: { select: { id: true, name: true } },
};

const priorityRank = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export function serializeTask(task) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    dueDate: toDateOnly(task.dueDate),
    priority: task.priority,
    status: task.status,
    completedAt: task.completedAt,
    category: task.category ?? null,
    project: task.project ?? null,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

function sortTasks(tasks) {
  return tasks.sort((a, b) => {
    if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return 1;
    if (b.status === 'COMPLETED' && a.status !== 'COMPLETED') return -1;
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate < b.dueDate ? -1 : 1;
    }
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    const priority = priorityRank[a.priority] - priorityRank[b.priority];
    if (priority !== 0) return priority;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

export async function listTasks(userId, filters = {}) {
  const context = await getUserContext(userId);
  const today = parseDateOnly(context.today);
  const where = { userId };

  if (filters.status) where.status = filters.status;
  if (filters.priority) where.priority = filters.priority;
  if (filters.categoryId) where.categoryId = filters.categoryId;
  if (filters.projectId) where.projectId = filters.projectId;
  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search } },
      { description: { contains: filters.search } },
    ];
  }

  if (filters.view === 'today') {
    where.dueDate = today;
    where.status = { not: 'COMPLETED' };
  } else if (filters.view === 'overdue') {
    where.dueDate = { lt: today };
    where.status = { not: 'COMPLETED' };
  } else if (filters.view === 'upcoming') {
    where.dueDate = { gt: today };
    where.status = { not: 'COMPLETED' };
  } else if (filters.view === 'completed') {
    where.status = 'COMPLETED';
  }

  const tasks = await prisma.task.findMany({
    where,
    include: taskInclude,
    take: 500,
  });

  return sortTasks(tasks).map(serializeTask);
}

export async function getTask(userId, taskId) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: taskInclude,
  });
  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'That task could not be found.');
  }
  return serializeTask(task);
}

export async function createTask(userId, input) {
  await Promise.all([
    assertCategory(userId, input.categoryId, 'TASK'),
    assertProject(userId, input.projectId),
  ]);

  const task = await prisma.task.create({
    data: {
      userId,
      title: input.title,
      description: input.description ?? null,
      dueDate: parseDateOnly(input.dueDate),
      priority: input.priority,
      status: input.status,
      categoryId: input.categoryId ?? null,
      projectId: input.projectId ?? null,
      completedAt: input.status === 'COMPLETED' ? new Date() : null,
    },
    include: taskInclude,
  });
  return serializeTask(task);
}

export async function updateTask(userId, taskId, input) {
  const existing = await prisma.task.findFirst({
    where: { id: taskId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That task could not be found.');
  }

  await Promise.all([
    input.categoryId !== undefined
      ? assertCategory(userId, input.categoryId, 'TASK')
      : null,
    input.projectId !== undefined
      ? assertProject(userId, input.projectId)
      : null,
  ]);

  const data = {};
  for (const key of ['title', 'description', 'priority', 'status']) {
    if (input[key] !== undefined) data[key] = input[key] ?? null;
  }
  if (input.dueDate !== undefined) data.dueDate = parseDateOnly(input.dueDate);
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;
  if (input.projectId !== undefined) data.projectId = input.projectId;

  if (input.status !== undefined) {
    data.completedAt =
      input.status === 'COMPLETED'
        ? existing.completedAt ?? new Date()
        : null;
  }

  const task = await prisma.task.update({
    where: { id: taskId },
    data,
    include: taskInclude,
  });
  return serializeTask(task);
}

export async function deleteTask(userId, taskId) {
  const result = await prisma.task.deleteMany({
    where: { id: taskId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That task could not be found.');
  }
}

export async function taskSummary(userId) {
  const context = await getUserContext(userId);
  const today = parseDateOnly(context.today);

  const [todayCount, overdueCount, upcomingCount, completedCount, openCount] =
    await Promise.all([
      prisma.task.count({
        where: { userId, dueDate: today, status: { not: 'COMPLETED' } },
      }),
      prisma.task.count({
        where: { userId, dueDate: { lt: today }, status: { not: 'COMPLETED' } },
      }),
      prisma.task.count({
        where: { userId, dueDate: { gt: today }, status: { not: 'COMPLETED' } },
      }),
      prisma.task.count({ where: { userId, status: 'COMPLETED' } }),
      prisma.task.count({ where: { userId, status: { not: 'COMPLETED' } } }),
    ]);

  return {
    today: todayCount,
    overdue: overdueCount,
    upcoming: upcomingCount,
    completed: completedCount,
    open: openCount,
    todayDate: context.today,
  };
}
