import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import { assertCategory } from './access.service.js';

function serializeNote(note, { detail = false } = {}) {
  return {
    id: note.id,
    title: note.title,
    content: detail ? note.content : note.content.slice(0, 220),
    category: note.category ?? null,
    isPinned: note.isPinned,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  };
}

const noteInclude = {
  category: { select: { id: true, name: true, color: true } },
};

export async function listNotes(userId, filters = {}) {
  const notes = await prisma.note.findMany({
    where: {
      userId,
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.pinned !== undefined ? { isPinned: filters.pinned } : {}),
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search } },
              { content: { contains: filters.search } },
            ],
          }
        : {}),
    },
    include: noteInclude,
    orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    take: 300,
  });
  return notes.map((note) => serializeNote(note));
}

export async function getNote(userId, noteId) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    include: noteInclude,
  });
  if (!note) {
    throw new AppError(404, 'NOT_FOUND', 'That note could not be found.');
  }
  return serializeNote(note, { detail: true });
}

export async function createNote(userId, input) {
  await assertCategory(userId, input.categoryId, 'NOTE');
  const note = await prisma.note.create({
    data: {
      userId,
      title: input.title,
      content: input.content,
      categoryId: input.categoryId ?? null,
      isPinned: input.isPinned,
    },
    include: noteInclude,
  });
  return serializeNote(note, { detail: true });
}

export async function updateNote(userId, noteId, input) {
  const existing = await prisma.note.findFirst({
    where: { id: noteId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That note could not be found.');
  }
  if (input.categoryId !== undefined) {
    await assertCategory(userId, input.categoryId, 'NOTE');
  }

  const data = {};
  for (const key of ['title', 'content', 'isPinned']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;

  const note = await prisma.note.update({
    where: { id: noteId },
    data,
    include: noteInclude,
  });
  return serializeNote(note, { detail: true });
}

export async function deleteNote(userId, noteId) {
  const result = await prisma.note.deleteMany({
    where: { id: noteId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That note could not be found.');
  }
}
