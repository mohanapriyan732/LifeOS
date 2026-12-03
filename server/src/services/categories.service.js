import { prisma } from '../db/prisma.js';
import { assertCategory } from './access.service.js';
import { AppError } from '../utils/AppError.js';

function serializeCategory(category) {
  return {
    id: category.id,
    type: category.type,
    name: category.name,
    color: category.color,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

export async function listCategories(userId, { type } = {}) {
  const categories = await prisma.category.findMany({
    where: { userId, ...(type ? { type } : {}) },
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
  });
  return categories.map(serializeCategory);
}

export async function createCategory(userId, input) {
  const category = await prisma.category.create({
    data: {
      userId,
      type: input.type,
      name: input.name,
      color: input.color,
    },
  });
  return serializeCategory(category);
}

export async function updateCategory(userId, categoryId, input) {
  await assertCategory(userId, categoryId);
  const category = await prisma.category.update({
    where: { id: categoryId },
    data: input,
  });
  return serializeCategory(category);
}

export async function deleteCategory(userId, categoryId) {
  const result = await prisma.category.deleteMany({
    where: { id: categoryId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That category could not be found.');
  }
}
