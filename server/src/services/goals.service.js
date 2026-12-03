import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import { parseDateOnly, toDateOnly } from '../utils/dates.js';
import { assertCategory } from './access.service.js';
import { serializeMilestone } from './projects.service.js';

const goalInclude = {
  category: { select: { id: true, name: true, color: true } },
  milestones: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
};

export function serializeGoal(goal, { detail = false } = {}) {
  const milestones = goal.milestones?.map(serializeMilestone) ?? [];
  const completedMilestones = milestones.filter((item) => item.isCompleted).length;
  return {
    id: goal.id,
    title: goal.title,
    description: goal.description,
    targetDate: toDateOnly(goal.targetDate),
    status: goal.status,
    progress: goal.progress,
    completedAt: goal.completedAt,
    category: goal.category ?? null,
    milestoneCount: milestones.length,
    completedMilestoneCount: completedMilestones,
    milestones: detail ? milestones : undefined,
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  };
}

export async function listGoals(userId, filters = {}) {
  const goals = await prisma.goal.findMany({
    where: {
      userId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search } },
              { description: { contains: filters.search } },
            ],
          }
        : {}),
    },
    include: goalInclude,
    orderBy: [{ targetDate: 'asc' }, { createdAt: 'desc' }],
  });
  return goals.map((goal) => serializeGoal(goal));
}

export async function getGoal(userId, goalId) {
  const goal = await prisma.goal.findFirst({
    where: { id: goalId, userId },
    include: goalInclude,
  });
  if (!goal) {
    throw new AppError(404, 'NOT_FOUND', 'That goal could not be found.');
  }
  return serializeGoal(goal, { detail: true });
}

export async function createGoal(userId, input) {
  await assertCategory(userId, input.categoryId, 'GOAL');
  const goal = await prisma.goal.create({
    data: {
      userId,
      title: input.title,
      description: input.description ?? null,
      targetDate: parseDateOnly(input.targetDate),
      status: input.status,
      progress: input.status === 'COMPLETED' ? 100 : input.progress,
      completedAt: input.status === 'COMPLETED' ? new Date() : null,
      categoryId: input.categoryId ?? null,
    },
    include: goalInclude,
  });
  return serializeGoal(goal);
}

export async function updateGoal(userId, goalId, input) {
  const existing = await prisma.goal.findFirst({
    where: { id: goalId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That goal could not be found.');
  }
  if (input.categoryId !== undefined) {
    await assertCategory(userId, input.categoryId, 'GOAL');
  }

  const data = {};
  for (const key of ['title', 'description', 'status', 'progress']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.targetDate !== undefined) {
    data.targetDate = parseDateOnly(input.targetDate);
  }
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;

  if (input.status !== undefined) {
    if (input.status === 'COMPLETED') {
      data.progress = 100;
      data.completedAt = existing.completedAt ?? new Date();
    } else {
      data.completedAt = null;
    }
  }

  const goal = await prisma.goal.update({
    where: { id: goalId },
    data,
    include: goalInclude,
  });
  return serializeGoal(goal);
}

export async function deleteGoal(userId, goalId) {
  const result = await prisma.goal.deleteMany({
    where: { id: goalId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That goal could not be found.');
  }
}
