import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import { parseDateOnly } from '../utils/dates.js';
import { assertGoal } from './access.service.js';
import { serializeMilestone } from './projects.service.js';

async function findMilestone(userId, milestoneId) {
  const milestone = await prisma.milestone.findFirst({
    where: {
      id: milestoneId,
      OR: [{ goal: { userId } }, { project: { userId } }],
    },
  });
  if (!milestone) {
    throw new AppError(404, 'NOT_FOUND', 'That milestone could not be found.');
  }
  return milestone;
}

export async function createMilestone(userId, input) {
  if (input.goalId) await assertGoal(userId, input.goalId);
  if (input.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, userId },
    });
    if (!project) {
      throw new AppError(422, 'INVALID_PROJECT', 'Choose a valid project.');
    }
  }

  const milestone = await prisma.milestone.create({
    data: {
      title: input.title,
      dueDate: parseDateOnly(input.dueDate),
      sortOrder: input.sortOrder,
      isCompleted: input.isCompleted,
      completedAt: input.isCompleted ? new Date() : null,
      goalId: input.goalId ?? null,
      projectId: input.projectId ?? null,
    },
  });
  return serializeMilestone(milestone);
}

export async function updateMilestone(userId, milestoneId, input) {
  const existing = await findMilestone(userId, milestoneId);
  const data = {};
  for (const key of ['title', 'sortOrder', 'isCompleted']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.dueDate !== undefined) data.dueDate = parseDateOnly(input.dueDate);
  if (input.isCompleted !== undefined) {
    data.completedAt = input.isCompleted
      ? existing.completedAt ?? new Date()
      : null;
  }

  const milestone = await prisma.milestone.update({
    where: { id: milestoneId },
    data,
  });
  return serializeMilestone(milestone);
}

export async function deleteMilestone(userId, milestoneId) {
  await findMilestone(userId, milestoneId);
  await prisma.milestone.delete({ where: { id: milestoneId } });
}
