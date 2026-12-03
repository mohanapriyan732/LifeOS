import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';
import { parseDateOnly, toDateOnly } from '../utils/dates.js';

function item({
  id,
  type,
  title,
  date,
  status = null,
  detail = null,
  context = null,
}) {
  return { id: `${type}-${id}`, sourceId: id, type, title, date, status, detail, context };
}

export async function getCalendar(userId, { from, to }) {
  const start = parseDateOnly(from);
  const end = parseDateOnly(to);
  if (!start || !end) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Choose a valid date range.');
  }
  if (start > end) {
    throw new AppError(422, 'VALIDATION_ERROR', 'The start date must come first.');
  }

  const range = { gte: start, lte: end };

  const [tasks, projects, goals, subjects, milestones] = await Promise.all([
    prisma.task.findMany({
      where: { userId, dueDate: range },
      include: { project: { select: { name: true } } },
    }),
    prisma.project.findMany({
      where: { userId, deadline: range },
    }),
    prisma.goal.findMany({
      where: { userId, targetDate: range },
    }),
    prisma.subject.findMany({
      where: { userId, examDate: range },
    }),
    prisma.milestone.findMany({
      where: {
        dueDate: range,
        OR: [{ goal: { userId } }, { project: { userId } }],
      },
      include: {
        goal: { select: { title: true } },
        project: { select: { name: true } },
      },
    }),
  ]);

  const items = [
    ...tasks.map((task) =>
      item({
        id: task.id,
        type: 'task',
        title: task.title,
        date: toDateOnly(task.dueDate),
        status: task.status,
        detail: task.priority,
        context: task.project?.name ?? null,
      }),
    ),
    ...projects.map((project) =>
      item({
        id: project.id,
        type: 'project',
        title: project.name,
        date: toDateOnly(project.deadline),
        status: project.status,
        detail: `${project.progress}% complete`,
      }),
    ),
    ...goals.map((goal) =>
      item({
        id: goal.id,
        type: 'goal',
        title: goal.title,
        date: toDateOnly(goal.targetDate),
        status: goal.status,
        detail: `${goal.progress}% complete`,
      }),
    ),
    ...subjects.map((subject) =>
      item({
        id: subject.id,
        type: 'exam',
        title: `${subject.name} exam`,
        date: toDateOnly(subject.examDate),
      }),
    ),
    ...milestones.map((milestone) =>
      item({
        id: milestone.id,
        type: 'milestone',
        title: milestone.title,
        date: toDateOnly(milestone.dueDate),
        status: milestone.isCompleted ? 'COMPLETED' : 'OPEN',
        context: milestone.goal?.title ?? milestone.project?.name ?? null,
      }),
    ),
  ].sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date.localeCompare(b.date)));

  return {
    from,
    to,
    items,
    counts: items.reduce((accumulator, entry) => {
      accumulator[entry.date] = (accumulator[entry.date] ?? 0) + 1;
      return accumulator;
    }, {}),
  };
}
