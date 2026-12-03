import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';

export async function assertCategory(userId, categoryId, type) {
  if (!categoryId) return null;
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId, ...(type ? { type } : {}) },
  });
  if (!category) {
    throw new AppError(422, 'INVALID_CATEGORY', 'Choose a valid category.');
  }
  return category;
}

export async function assertProject(userId, projectId) {
  if (!projectId) return null;
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
  });
  if (!project) {
    throw new AppError(422, 'INVALID_PROJECT', 'Choose a valid project.');
  }
  return project;
}

export async function assertSubject(userId, subjectId) {
  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
  });
  if (!subject) {
    throw new AppError(404, 'NOT_FOUND', 'That subject could not be found.');
  }
  return subject;
}

export async function assertTopic(userId, topicId, subjectId) {
  if (!topicId) return null;
  const topic = await prisma.topic.findFirst({
    where: {
      id: topicId,
      ...(subjectId ? { subjectId } : {}),
      subject: { userId },
    },
  });
  if (!topic) {
    throw new AppError(422, 'INVALID_TOPIC', 'Choose a topic in this subject.');
  }
  return topic;
}

export async function assertGoal(userId, goalId) {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, userId } });
  if (!goal) {
    throw new AppError(404, 'NOT_FOUND', 'That goal could not be found.');
  }
  return goal;
}
