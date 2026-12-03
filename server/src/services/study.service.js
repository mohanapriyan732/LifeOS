import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import {
  addDaysOnly,
  parseDateOnly,
  recentDates,
  toDateOnly,
} from '../utils/dates.js';
import { assertSubject, assertTopic } from './access.service.js';
import { getUserContext } from './userContext.service.js';

function serializeTopic(topic) {
  return {
    id: topic.id,
    subjectId: topic.subjectId,
    title: topic.title,
    isCompleted: topic.isCompleted,
    completedAt: topic.completedAt,
    targetMinutes: topic.targetMinutes,
    sortOrder: topic.sortOrder,
    createdAt: topic.createdAt,
    updatedAt: topic.updatedAt,
  };
}

function serializeSession(session) {
  return {
    id: session.id,
    subjectId: session.subjectId,
    topicId: session.topicId,
    studiedOn: toDateOnly(session.studiedOn),
    durationMinutes: session.durationMinutes,
    notes: session.notes,
    subject: session.subject
      ? {
          id: session.subject.id,
          name: session.subject.name,
          color: session.subject.color,
        }
      : null,
    topic: session.topic
      ? { id: session.topic.id, title: session.topic.title }
      : null,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}

function serializeSubject(subject, context, sessions) {
  const weekStart = parseDateOnly(context.weekStart);
  const weekEnd = parseDateOnly(context.weekEnd);
  const today = parseDateOnly(context.today);
  const allSessions = sessions ?? subject.sessions ?? [];
  const totalMinutes = allSessions.reduce(
    (sum, session) => sum + session.durationMinutes,
    0,
  );
  const weekMinutes = allSessions
    .filter(
      (session) =>
        session.studiedOn >= weekStart && session.studiedOn <= weekEnd,
    )
    .reduce((sum, session) => sum + session.durationMinutes, 0);
  const todayMinutes = allSessions
    .filter(
      (session) =>
        toDateOnly(session.studiedOn) === toDateOnly(today),
    )
    .reduce((sum, session) => sum + session.durationMinutes, 0);

  const topics = subject.topics?.map(serializeTopic) ?? [];
  return {
    id: subject.id,
    name: subject.name,
    description: subject.description,
    color: subject.color,
    examDate: toDateOnly(subject.examDate),
    weeklyTargetMinutes: subject.weeklyTargetMinutes,
    totalMinutes,
    weekMinutes,
    todayMinutes,
    sessionCount: allSessions.length,
    topics,
    topicCount: topics.length,
    completedTopicCount: topics.filter((topic) => topic.isCompleted).length,
    lastStudiedOn:
      allSessions.length > 0
        ? toDateOnly(
            allSessions.reduce(
              (latest, session) =>
                session.studiedOn > latest ? session.studiedOn : latest,
              allSessions[0].studiedOn,
            ),
          )
        : null,
    createdAt: subject.createdAt,
    updatedAt: subject.updatedAt,
  };
}

const subjectInclude = {
  topics: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
  sessions: { select: { studiedOn: true, durationMinutes: true } },
};

export async function listSubjects(userId) {
  const context = await getUserContext(userId);
  const subjects = await prisma.subject.findMany({
    where: { userId },
    include: subjectInclude,
    orderBy: [{ examDate: 'asc' }, { name: 'asc' }],
  });
  return subjects.map((subject) => serializeSubject(subject, context));
}

export async function getSubject(userId, subjectId) {
  const context = await getUserContext(userId);
  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
    include: subjectInclude,
  });
  if (!subject) {
    throw new AppError(404, 'NOT_FOUND', 'That subject could not be found.');
  }
  return serializeSubject(subject, context);
}

export async function createSubject(userId, input) {
  const subject = await prisma.subject.create({
    data: {
      userId,
      name: input.name,
      description: input.description ?? null,
      color: input.color,
      examDate: parseDateOnly(input.examDate),
      weeklyTargetMinutes: input.weeklyTargetMinutes ?? null,
    },
    include: subjectInclude,
  });
  const context = await getUserContext(userId);
  return serializeSubject(subject, context);
}

export async function updateSubject(userId, subjectId, input) {
  const existing = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That subject could not be found.');
  }

  const data = {};
  for (const key of ['name', 'description', 'color', 'weeklyTargetMinutes']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.examDate !== undefined) data.examDate = parseDateOnly(input.examDate);

  const subject = await prisma.subject.update({
    where: { id: subjectId },
    data,
    include: subjectInclude,
  });
  const context = await getUserContext(userId);
  return serializeSubject(subject, context);
}

export async function deleteSubject(userId, subjectId) {
  const result = await prisma.subject.deleteMany({
    where: { id: subjectId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That subject could not be found.');
  }
}

export async function createTopic(userId, subjectId, input) {
  await assertSubject(userId, subjectId);
  const topic = await prisma.topic.create({
    data: {
      subjectId,
      title: input.title,
      targetMinutes: input.targetMinutes ?? null,
      sortOrder: input.sortOrder,
      isCompleted: input.isCompleted,
      completedAt: input.isCompleted ? new Date() : null,
    },
  });
  return serializeTopic(topic);
}

export async function updateTopic(userId, topicId, input) {
  const existing = await prisma.topic.findFirst({
    where: { id: topicId, subject: { userId } },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That topic could not be found.');
  }
  const data = {};
  for (const key of ['title', 'targetMinutes', 'sortOrder', 'isCompleted']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.isCompleted !== undefined) {
    data.completedAt = input.isCompleted
      ? existing.completedAt ?? new Date()
      : null;
  }
  const topic = await prisma.topic.update({ where: { id: topicId }, data });
  return serializeTopic(topic);
}

export async function deleteTopic(userId, topicId) {
  const result = await prisma.topic.deleteMany({
    where: { id: topicId, subject: { userId } },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That topic could not be found.');
  }
}

function validDateRange(from, to) {
  if (from && !parseDateOnly(from)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid start date.');
  }
  if (to && !parseDateOnly(to)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid end date.');
  }
}

export async function listSessions(userId, filters = {}) {
  validDateRange(filters.from, filters.to);
  const sessions = await prisma.studySession.findMany({
    where: {
      userId,
      ...(filters.subjectId ? { subjectId: filters.subjectId } : {}),
      ...(filters.from || filters.to
        ? {
            studiedOn: {
              ...(filters.from ? { gte: parseDateOnly(filters.from) } : {}),
              ...(filters.to ? { lte: parseDateOnly(filters.to) } : {}),
            },
          }
        : {}),
    },
    include: {
      subject: { select: { id: true, name: true, color: true } },
      topic: { select: { id: true, title: true } },
    },
    orderBy: [{ studiedOn: 'desc' }, { createdAt: 'desc' }],
    take: filters.limit ?? 100,
  });
  return sessions.map(serializeSession);
}

export async function createSession(userId, input) {
  if (!parseDateOnly(input.studiedOn)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid study date.');
  }
  await assertSubject(userId, input.subjectId);
  if (input.topicId) {
    await assertTopic(userId, input.topicId, input.subjectId);
  }

  const session = await prisma.studySession.create({
    data: {
      userId,
      subjectId: input.subjectId,
      topicId: input.topicId ?? null,
      studiedOn: parseDateOnly(input.studiedOn),
      durationMinutes: input.durationMinutes,
      notes: input.notes ?? null,
    },
    include: {
      subject: { select: { id: true, name: true, color: true } },
      topic: { select: { id: true, title: true } },
    },
  });
  return serializeSession(session);
}

export async function updateSession(userId, sessionId, input) {
  const existing = await prisma.studySession.findFirst({
    where: { id: sessionId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'That study session could not be found.');
  }
  if (input.studiedOn !== undefined && !parseDateOnly(input.studiedOn)) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid study date.');
  }
  if (input.subjectId !== undefined) {
    await assertSubject(userId, input.subjectId);
  }
  if (input.topicId) {
    await assertTopic(
      userId,
      input.topicId,
      input.subjectId ?? existing.subjectId,
    );
  }

  const data = {};
  for (const key of ['subjectId', 'durationMinutes', 'notes']) {
    if (input[key] !== undefined) data[key] = input[key];
  }
  if (input.topicId !== undefined) data.topicId = input.topicId;
  if (input.studiedOn !== undefined) {
    data.studiedOn = parseDateOnly(input.studiedOn);
  }

  const session = await prisma.studySession.update({
    where: { id: sessionId },
    data,
    include: {
      subject: { select: { id: true, name: true, color: true } },
      topic: { select: { id: true, title: true } },
    },
  });
  return serializeSession(session);
}

export async function deleteSession(userId, sessionId) {
  const result = await prisma.studySession.deleteMany({
    where: { id: sessionId, userId },
  });
  if (result.count === 0) {
    throw new AppError(404, 'NOT_FOUND', 'That study session could not be found.');
  }
}

export async function studySummary(userId) {
  const context = await getUserContext(userId);
  const weekStart = parseDateOnly(context.weekStart);
  const weekEnd = parseDateOnly(context.weekEnd);
  const today = parseDateOnly(context.today);

  const [sessions, subjects] = await Promise.all([
    prisma.studySession.findMany({
      where: { userId },
      select: {
        studiedOn: true,
        durationMinutes: true,
        subjectId: true,
        subject: { select: { name: true, color: true } },
      },
    }),
    prisma.subject.count({ where: { userId } }),
  ]);

  const totalMinutes = sessions.reduce(
    (sum, session) => sum + session.durationMinutes,
    0,
  );
  const weekSessions = sessions.filter(
    (session) =>
      session.studiedOn >= weekStart && session.studiedOn <= weekEnd,
  );
  const weekMinutes = weekSessions.reduce(
    (sum, session) => sum + session.durationMinutes,
    0,
  );
  const todayMinutes = sessions
    .filter((session) => toDateOnly(session.studiedOn) === context.today)
    .reduce((sum, session) => sum + session.durationMinutes, 0);

  const days = new Set(sessions.map((session) => toDateOnly(session.studiedOn)));
  let cursor = context.today;
  if (!days.has(cursor)) cursor = addDaysOnly(cursor, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDaysOnly(cursor, -1);
  }

  const daily = recentDates(7, context.today).map((date) => ({
    date,
    minutes: sessions
      .filter((session) => toDateOnly(session.studiedOn) === date)
      .reduce((sum, session) => sum + session.durationMinutes, 0),
  }));

  const bySubject = new Map();
  for (const session of weekSessions) {
    const current = bySubject.get(session.subjectId) ?? {
      id: session.subjectId,
      name: session.subject.name,
      color: session.subject.color,
      minutes: 0,
    };
    current.minutes += session.durationMinutes;
    bySubject.set(session.subjectId, current);
  }

  return {
    totalMinutes,
    weekMinutes,
    todayMinutes,
    streak,
    subjectCount: subjects,
    sessionCount: sessions.length,
    daily,
    topSubjects: [...bySubject.values()]
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 4),
    weekStart: context.weekStart,
    weekEnd: context.weekEnd,
  };
}

export { serializeSession, serializeTopic };
