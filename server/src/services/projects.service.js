import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import { parseDateOnly, toDateOnly } from '../utils/dates.js';
import { assertCategory } from './access.service.js';

const projectInclude = {
  category: { select: { id: true, name: true, color: true } },
  milestones: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
  tasks: {
    select: {
      id: true,
      title: true,
      status: true,
      priority: true,
      dueDate: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  },
  _count: { select: { tasks: true } },
};

export function serializeMilestone(milestone) {
  return {
    id: milestone.id,
    title: milestone.title,
    dueDate: toDateOnly(milestone.dueDate),
    isCompleted: milestone.isCompleted,
    completedAt: milestone.completedAt,
    sortOrder: milestone.sortOrder,
    goalId: milestone.goalId,
    projectId: milestone.projectId,
    createdAt: milestone.createdAt,
    updatedAt: milestone.updatedAt,
  };
}

export function serializeProject(project, { detail = false } = {}) {
  const milestones = project.milestones?.map(serializeMilestone) ?? [];
  const completedMilestones = milestones.filter((item) => item.isCompleted).length;
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    notes: project.notes,
    startDate: toDateOnly(project.startDate),
    deadline: toDateOnly(project.deadline),
    status: project.status,
    priority: project.priority,
    progress: project.progress,
    category: project.category ?? null,
    milestoneCount: milestones.length,
    completedMilestoneCount: completedMilestones,
    milestoneProgress:
      milestones.length > 0
        ? Math.round((completedMilestones / milestones.length) * 100)
        : null,
    taskCount: project._count?.tasks ?? project.tasks?.length ?? 0,
    milestones: detail ? milestones : undefined,
    tasks: detail
      ? project.tasks.map((task) => ({
          id: task.id,
          title: task.title,
          status: task.status,
          priority: task.priority,
          dueDate: toDateOnly(task.dueDate),
        }))
      : undefined,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function listProjects(userId, filters = {}) {
  const projects = await prisma.project.findMany({
    where: {
      userId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search } },
              { description: { contains: filters.search } },
            ],
          }
        : {}),
    },
    include: projectInclude,
    orderBy: [{ deadline: 'asc' }, { createdAt: 'desc' }],
  });
  return projects.map((project) => serializeProject(project));
}

export async function getProject(userId, projectId) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
    include: projectInclude,
  });
  if (!project) {
    throw new AppError(404, 'NOT_FOUND', 'That project could not be found.');
  }
  return serializeProject(project, { detail: true });
}

export async function createProject(userId, input) {
  await assertCategory(userId, input.categoryId, 'PROJECT');
  const project = await prisma.project.create({
    data: {
      userId,
      name: input.name,
      description: input.description ?? null,
      notes: input.notes ?? null,
      startDate: parseDateOnly(input.startDate),
      deadline: parseDateOnly(input.deadline),
      status: input.status,
      priority: input.priority,
      progress: input.status === 'COMPLETED' ? 100 : input.progress,
      categoryId: input.categoryId ?? null,
    },
    include: projectInclude,
  });
  return serializeProject(project);
}

export async function updateProject(userId, projectId, input) {
  const existing = await prisma.project.findFirst({
    where: { id: projectId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That project could not be found.');
  }
  if (input.categoryId !== undefined) {
    await assertCategory(userId, input.categoryId, 'PROJECT');
  }

  const data = {};
  for (const key of [
    'name',
    'description',
    'notes',
    'status',
    'priority',
    'progress',
  ]) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.startDate !== undefined) {
    data.startDate = parseDateOnly(input.startDate);
  }
  if (input.deadline !== undefined) data.deadline = parseDateOnly(input.deadline);
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;
  if (input.status === 'COMPLETED') data.progress = 100;

  const project = await prisma.project.update({
    where: { id: projectId },
    data,
    include: projectInclude,
  });
  return serializeProject(project);
}

export async function deleteProject(userId, projectId) {
  const result = await prisma.project.deleteMany({
    where: { id: projectId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That project could not be found.');
  }
}
