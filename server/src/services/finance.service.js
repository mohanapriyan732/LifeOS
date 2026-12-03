import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import {
  lastNMonths,
  parseDateOnly,
  toDateOnly,
} from '../utils/dates.js';
import { assertCategory } from './access.service.js';
import { getUserContext } from './userContext.service.js';

const transactionInclude = {
  category: { select: { id: true, name: true, color: true } },
};

function serializeTransaction(transaction) {
  return {
    id: transaction.id,
    type: transaction.type,
    amountCents: transaction.amountCents,
    description: transaction.description,
    occurredOn: toDateOnly(transaction.occurredOn),
    notes: transaction.notes,
    category: transaction.category ?? null,
    createdAt: transaction.createdAt,
    updatedAt: transaction.updatedAt,
  };
}

function serializeSavingsGoal(goal) {
  return {
    id: goal.id,
    name: goal.name,
    targetCents: goal.targetCents,
    savedCents: goal.savedCents,
    targetDate: toDateOnly(goal.targetDate),
    note: goal.note,
    completedAt: goal.completedAt,
    progress:
      goal.targetCents > 0
        ? Math.min(100, Math.round((goal.savedCents / goal.targetCents) * 100))
        : 0,
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  };
}

function validRange(from, to) {
  if (from && !parseDateOnly(from)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid start date.');
  }
  if (to && !parseDateOnly(to)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid end date.');
  }
}

export async function listTransactions(userId, filters = {}) {
  validRange(filters.from, filters.to);
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.search
        ? { description: { contains: filters.search } }
        : {}),
      ...(filters.from || filters.to
        ? {
            occurredOn: {
              ...(filters.from ? { gte: parseDateOnly(filters.from) } : {}),
              ...(filters.to ? { lte: parseDateOnly(filters.to) } : {}),
            },
          }
        : {}),
    },
    include: transactionInclude,
    orderBy: [{ occurredOn: 'desc' }, { createdAt: 'desc' }],
    take: filters.limit ?? 200,
  });
  return transactions.map(serializeTransaction);
}

export async function createTransaction(userId, input) {
  if (!parseDateOnly(input.occurredOn)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid date.');
  }
  await assertCategory(userId, input.categoryId, 'TRANSACTION');
  const transaction = await prisma.transaction.create({
    data: {
      userId,
      type: input.type,
      amountCents: input.amountCents,
      description: input.description,
      occurredOn: parseDateOnly(input.occurredOn),
      categoryId: input.categoryId ?? null,
      notes: input.notes ?? null,
    },
    include: transactionInclude,
  });
  return serializeTransaction(transaction);
}

export async function updateTransaction(userId, transactionId, input) {
  const existing = await prisma.transaction.findFirst({
    where: { id: transactionId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That transaction could not be found.');
  }
  if (input.occurredOn !== undefined && !parseDateOnly(input.occurredOn)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid date.');
  }
  if (input.categoryId !== undefined) {
    await assertCategory(userId, input.categoryId, 'TRANSACTION');
  }

  const data = {};
  for (const key of ['type', 'amountCents', 'description', 'notes']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.occurredOn !== undefined) {
    data.occurredOn = parseDateOnly(input.occurredOn);
  }
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;

  const transaction = await prisma.transaction.update({
    where: { id: transactionId },
    data,
    include: transactionInclude,
  });
  return serializeTransaction(transaction);
}

export async function deleteTransaction(userId, transactionId) {
  const result = await prisma.transaction.deleteMany({
    where: { id: transactionId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That transaction could not be found.');
  }
}

export async function financeSummary(userId, { from, to } = {}) {
  const context = await getUserContext(userId);
  validRange(from, to);
  const rangeFrom = from || context.month.from;
  const rangeTo = to || context.month.to;

  const months = lastNMonths(6, context.today);
  const trendStart = `${months[0]}-01`;

  const [transactions, trendTransactions, savingsGoals] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId,
        occurredOn: {
          gte: parseDateOnly(rangeFrom),
          lte: parseDateOnly(rangeTo),
        },
      },
      include: transactionInclude,
      orderBy: [{ occurredOn: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        occurredOn: {
          gte: parseDateOnly(trendStart),
          lte: parseDateOnly(context.month.to),
        },
      },
      select: { type: true, amountCents: true, occurredOn: true },
    }),
    prisma.savingsGoal.findMany({
      where: { userId },
      orderBy: [{ completedAt: 'asc' }, { createdAt: 'desc' }],
    }),
  ]);

  let incomeCents = 0;
  let expenseCents = 0;
  const categoryMap = new Map();
  for (const transaction of transactions) {
    if (transaction.type === 'INCOME') incomeCents += transaction.amountCents;
    else expenseCents += transaction.amountCents;

    const key = transaction.category?.id ?? 'uncategorized';
    const current = categoryMap.get(key) ?? {
      id: key,
      name: transaction.category?.name ?? 'Uncategorized',
      color: transaction.category?.color ?? '#64748b',
      incomeCents: 0,
      expenseCents: 0,
    };
    if (transaction.type === 'INCOME') current.incomeCents += transaction.amountCents;
    else current.expenseCents += transaction.amountCents;
    categoryMap.set(key, current);
  }

  const trendMap = new Map(
    months.map((month) => [month, { month, incomeCents: 0, expenseCents: 0 }]),
  );
  for (const transaction of trendTransactions) {
    const month = toDateOnly(transaction.occurredOn).slice(0, 7);
    const point = trendMap.get(month);
    if (!point) continue;
    if (transaction.type === 'INCOME') point.incomeCents += transaction.amountCents;
    else point.expenseCents += transaction.amountCents;
  }

  const savings = savingsGoals.map(serializeSavingsGoal);
  return {
    range: { from: rangeFrom, to: rangeTo },
    incomeCents,
    expenseCents,
    balanceCents: incomeCents - expenseCents,
    transactionCount: transactions.length,
    byCategory: [...categoryMap.values()].sort(
      (a, b) => b.expenseCents + b.incomeCents - (a.expenseCents + a.incomeCents),
    ),
    trend: [...trendMap.values()],
    savingsGoals: savings,
    savingsSavedCents: savings.reduce((sum, goal) => sum + goal.savedCents, 0),
    savingsTargetCents: savings.reduce((sum, goal) => sum + goal.targetCents, 0),
    currency: context.settings?.currency ?? 'USD',
  };
}

export async function listSavingsGoals(userId) {
  const goals = await prisma.savingsGoal.findMany({
    where: { userId },
    orderBy: [{ completedAt: 'asc' }, { createdAt: 'desc' }],
  });
  return goals.map(serializeSavingsGoal);
}

export async function createSavingsGoal(userId, input) {
  const goal = await prisma.savingsGoal.create({
    data: {
      userId,
      name: input.name,
      targetCents: input.targetCents,
      savedCents: input.savedCents,
      targetDate: parseDateOnly(input.targetDate),
      note: input.note ?? null,
      completedAt:
        input.targetCents > 0 && input.savedCents >= input.targetCents
          ? new Date()
          : null,
    },
  });
  return serializeSavingsGoal(goal);
}

export async function updateSavingsGoal(userId, goalId, input) {
  const existing = await prisma.savingsGoal.findFirst({
    where: { id: goalId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That savings goal could not be found.');
  }

  const data = {};
  for (const key of ['name', 'targetCents', 'savedCents', 'note']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.targetDate !== undefined) {
    data.targetDate = parseDateOnly(input.targetDate);
  }

  const targetCents = input.targetCents ?? existing.targetCents;
  const savedCents = input.savedCents ?? existing.savedCents;
  if (targetCents > 0 && savedCents >= targetCents) {
    data.completedAt = existing.completedAt ?? new Date();
  } else {
    data.completedAt = null;
  }

  const goal = await prisma.savingsGoal.update({
    where: { id: goalId },
    data,
  });
  return serializeSavingsGoal(goal);
}

export async function adjustSavingsGoal(userId, goalId, input) {
  const existing = await prisma.savingsGoal.findFirst({
    where: { id: goalId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That savings goal could not be found.');
  }

  let savedCents = existing.savedCents;
  if (input.mode === 'set') savedCents = input.amountCents;
  if (input.mode === 'deposit') savedCents += input.amountCents;
  if (input.mode === 'withdraw') {
    savedCents = Math.max(0, savedCents - input.amountCents);
  }

  const goal = await prisma.savingsGoal.update({
    where: { id: goalId },
    data: {
      savedCents,
      completedAt:
        existing.targetCents > 0 && savedCents >= existing.targetCents
          ? existing.completedAt ?? new Date()
          : null,
    },
  });
  return serializeSavingsGoal(goal);
}

export async function deleteSavingsGoal(userId, goalId) {
  const result = await prisma.savingsGoal.deleteMany({
    where: { id: goalId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That savings goal could not be found.');
  }
}
