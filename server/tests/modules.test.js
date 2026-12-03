import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import dayjs from 'dayjs';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/db/prisma.js';
import { seedDatabase } from '../prisma/seed-data.js';

let userId;
let today;

async function seedTestUser() {
  await seedDatabase(prisma);
  const user = await prisma.user.findUniqueOrThrow({
    where: { email: 'test@lifeos.local' },
  });
  userId = user.id;
  const dashboard = await request(app).get('/api/v1/dashboard').expect(200);
  today = dashboard.body.data.context.today;
}

async function categoryOf(type) {
  const category = await prisma.category.findFirst({ where: { userId, type } });
  return category?.id ?? null;
}

beforeEach(async () => {
  await prisma.user.deleteMany();
  await seedTestUser();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('tasks API', () => {
  it('creates, filters, completes and deletes a task', async () => {
    const categoryId = await categoryOf('TASK');
    const created = await request(app)
      .post('/api/v1/tasks')
      .send({
        title: 'Write the module tests',
        description: 'Cover the real database paths.',
        dueDate: today,
        priority: 'HIGH',
        status: 'TODO',
        categoryId,
      })
      .expect(201);

    const task = created.body.data;
    expect(task.title).toBe('Write the module tests');
    expect(task.dueDate).toBe(today);
    expect(task.category.id).toBe(categoryId);
    expect(task.completedAt).toBeNull();

    const todayView = await request(app)
      .get('/api/v1/tasks?view=today')
      .expect(200);
    expect(todayView.body.data.some((item) => item.id === task.id)).toBe(true);

    const searched = await request(app)
      .get('/api/v1/tasks?search=module')
      .expect(200);
    expect(searched.body.data).toHaveLength(1);

    const completed = await request(app)
      .patch(`/api/v1/tasks/${task.id}`)
      .send({ status: 'COMPLETED' })
      .expect(200);
    expect(completed.body.data.status).toBe('COMPLETED');
    expect(completed.body.data.completedAt).toBeTruthy();

    const summary = await request(app).get('/api/v1/tasks/summary').expect(200);
    expect(summary.body.data.completed).toBe(1);
    expect(summary.body.data.today).toBe(0);

    await request(app).delete(`/api/v1/tasks/${task.id}`).expect(204);
    const afterDelete = await request(app)
      .get('/api/v1/tasks?search=module')
      .expect(200);
    expect(afterDelete.body.data).toHaveLength(0);
  });

  it('rejects an empty task title', async () => {
    const response = await request(app)
      .post('/api/v1/tasks')
      .send({ title: '   ' })
      .expect(422);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.fields.title).toBeTruthy();
  });
});

describe('projects, goals and milestones API', () => {
  it('tracks project milestones and linked tasks', async () => {
    const categoryId = await categoryOf('PROJECT');
    const projectResponse = await request(app)
      .post('/api/v1/projects')
      .send({
        name: 'Ship LifeOS modules',
        description: 'Finish every remaining module.',
        deadline: today,
        progress: 25,
        status: 'ACTIVE',
        categoryId,
      })
      .expect(201);

    const project = projectResponse.body.data;
    expect(project.milestoneCount).toBe(0);
    expect(project.taskCount).toBe(0);

    const milestoneResponse = await request(app)
      .post('/api/v1/milestones')
      .send({ title: 'Finish tasks module', dueDate: today, projectId: project.id })
      .expect(201);
    const milestone = milestoneResponse.body.data;

    await request(app)
      .post('/api/v1/tasks')
      .send({ title: 'Linked project task', projectId: project.id })
      .expect(201);

    await request(app)
      .patch(`/api/v1/milestones/${milestone.id}`)
      .send({ isCompleted: true })
      .expect(200);

    const detail = await request(app)
      .get(`/api/v1/projects/${project.id}`)
      .expect(200);
    expect(detail.body.data.milestones).toHaveLength(1);
    expect(detail.body.data.completedMilestoneCount).toBe(1);
    expect(detail.body.data.taskCount).toBe(1);
    expect(detail.body.data.tasks[0].title).toBe('Linked project task');

    await request(app).patch(`/api/v1/projects/${project.id}`).send({ progress: 60 }).expect(200);
    const updated = await request(app).get('/api/v1/projects').expect(200);
    expect(updated.body.data[0].progress).toBe(60);

    await request(app).delete(`/api/v1/projects/${project.id}`).expect(204);
    const milestones = await prisma.milestone.count({ where: { projectId: project.id } });
    expect(milestones).toBe(0);
  });

  it('updates goal progress and milestones', async () => {
    const goalResponse = await request(app)
      .post('/api/v1/goals')
      .send({ title: 'Read twelve books', targetDate: today, progress: 10 })
      .expect(201);
    const goal = goalResponse.body.data;

    const milestoneResponse = await request(app)
      .post('/api/v1/milestones')
      .send({ title: 'Finish book one', goalId: goal.id })
      .expect(201);

    const progressResponse = await request(app)
      .patch(`/api/v1/goals/${goal.id}`)
      .send({ progress: 50 })
      .expect(200);
    expect(progressResponse.body.data.progress).toBe(50);

    await request(app)
      .patch(`/api/v1/milestones/${milestoneResponse.body.data.id}`)
      .send({ isCompleted: true })
      .expect(200);

    const detail = await request(app).get(`/api/v1/goals/${goal.id}`).expect(200);
    expect(detail.body.data.milestones).toHaveLength(1);
    expect(detail.body.data.completedMilestoneCount).toBe(1);

    const completed = await request(app)
      .patch(`/api/v1/goals/${goal.id}`)
      .send({ status: 'COMPLETED' })
      .expect(200);
    expect(completed.body.data.progress).toBe(100);
    expect(completed.body.data.completedAt).toBeTruthy();

    await request(app).delete(`/api/v1/goals/${goal.id}`).expect(204);
  });
});

describe('study API', () => {
  it('records subjects, topics, sessions and weekly summary', async () => {
    const subjectResponse = await request(app)
      .post('/api/v1/study/subjects')
      .send({
        name: 'Organic Chemistry',
        color: '#1d4ed8',
        examDate: today,
        weeklyTargetMinutes: 300,
      })
      .expect(201);
    const subject = subjectResponse.body.data;
    expect(subject.examDate).toBe(today);

    const topicResponse = await request(app)
      .post(`/api/v1/study/subjects/${subject.id}/topics`)
      .send({ title: 'Functional groups', targetMinutes: 45 })
      .expect(201);
    const topic = topicResponse.body.data;

    await request(app)
      .post('/api/v1/study/sessions')
      .send({
        subjectId: subject.id,
        topicId: topic.id,
        studiedOn: today,
        durationMinutes: 35,
        notes: 'Covered alkanes.',
      })
      .expect(201);

    await request(app)
      .patch(`/api/v1/study/topics/${topic.id}`)
      .send({ isCompleted: true })
      .expect(200);

    const detail = await request(app)
      .get(`/api/v1/study/subjects/${subject.id}`)
      .expect(200);
    expect(detail.body.data.topicCount).toBe(1);
    expect(detail.body.data.completedTopicCount).toBe(1);
    expect(detail.body.data.totalMinutes).toBe(35);
    expect(detail.body.data.todayMinutes).toBe(35);

    const summary = await request(app).get('/api/v1/study/summary').expect(200);
    expect(summary.body.data.totalMinutes).toBe(35);
    expect(summary.body.data.todayMinutes).toBe(35);
    expect(summary.body.data.streak).toBe(1);
    expect(summary.body.data.sessionCount).toBe(1);
    expect(summary.body.data.daily).toHaveLength(7);

    const sessions = await request(app).get('/api/v1/study/sessions').expect(200);
    expect(sessions.body.data[0].subject.name).toBe('Organic Chemistry');

    await request(app).delete(`/api/v1/study/subjects/${subject.id}`).expect(204);
    const remaining = await prisma.studySession.count({ where: { subjectId: subject.id } });
    expect(remaining).toBe(0);
  });
});

describe('finance API', () => {
  it('totals income, expenses and savings balances', async () => {
    const categoryId = await categoryOf('TRANSACTION');

    await request(app)
      .post('/api/v1/finance/transactions')
      .send({
        type: 'INCOME',
        amountCents: 500000,
        description: 'Salary',
        occurredOn: today,
        categoryId,
      })
      .expect(201);

    const expense = await request(app)
      .post('/api/v1/finance/transactions')
      .send({
        type: 'EXPENSE',
        amountCents: 12345,
        description: 'Groceries',
        occurredOn: today,
      })
      .expect(201);
    expect(expense.body.data.amountCents).toBe(12345);

    const savings = await request(app)
      .post('/api/v1/finance/savings-goals')
      .send({ name: 'Emergency fund', targetCents: 100000, savedCents: 25000 })
      .expect(201);
    expect(savings.body.data.progress).toBe(25);

    const adjusted = await request(app)
      .post(`/api/v1/finance/savings-goals/${savings.body.data.id}/adjust`)
      .send({ mode: 'deposit', amountCents: 5000 })
      .expect(200);
    expect(adjusted.body.data.savedCents).toBe(30000);

    const summary = await request(app)
      .get(`/api/v1/finance/summary?from=${today}&to=${today}`)
      .expect(200);
    expect(summary.body.data.incomeCents).toBe(500000);
    expect(summary.body.data.expenseCents).toBe(12345);
    expect(summary.body.data.balanceCents).toBe(487655);
    expect(summary.body.data.transactionCount).toBe(2);
    expect(summary.body.data.savingsSavedCents).toBe(30000);
    expect(summary.body.data.byCategory).toHaveLength(2);
    expect(summary.body.data.trend).toHaveLength(6);

    await request(app)
      .delete(`/api/v1/finance/transactions/${expense.body.data.id}`)
      .expect(204);
    await request(app)
      .delete(`/api/v1/finance/savings-goals/${savings.body.data.id}`)
      .expect(204);
  });

  it('rejects a zero amount transaction', async () => {
    const response = await request(app)
      .post('/api/v1/finance/transactions')
      .send({
        type: 'EXPENSE',
        amountCents: 0,
        description: 'Invalid',
        occurredOn: today,
      })
      .expect(422);

    expect(response.body.error.fields.amountCents).toBeTruthy();
  });
});

describe('habits API', () => {
  it('toggles completions, computes streaks and archives habits', async () => {
    const habitResponse = await request(app)
      .post('/api/v1/habits')
      .send({ name: 'Read 20 minutes', frequency: 'DAILY', weeklyTarget: 7 })
      .expect(201);
    const habit = habitResponse.body.data;
    expect(habit.todayDone).toBe(false);
    expect(habit.last7).toHaveLength(7);

    const toggled = await request(app)
      .post(`/api/v1/habits/${habit.id}/toggle`)
      .send({ date: today })
      .expect(200);
    expect(toggled.body.data.completed).toBe(true);

    const list = await request(app).get('/api/v1/habits').expect(200);
    const updated = list.body.data.find((item) => item.id === habit.id);
    expect(updated.todayDone).toBe(true);
    expect(updated.weeklyCount).toBe(1);
    expect(updated.completionCount).toBe(1);
    expect(updated.currentStreak).toBe(1);

    const summary = await request(app).get('/api/v1/habits/summary').expect(200);
    expect(summary.body.data.activeCount).toBe(1);
    expect(summary.body.data.completedToday).toBe(1);
    expect(summary.body.data.completionRate).toBe(100);

    const future = dayjs(today).add(1, 'day').format('YYYY-MM-DD');
    const rejected = await request(app)
      .post(`/api/v1/habits/${habit.id}/toggle`)
      .send({ date: future })
      .expect(422);
    expect(rejected.body.error.code).toBe('FUTURE_DATE');

    await request(app)
      .patch(`/api/v1/habits/${habit.id}`)
      .send({ archived: true })
      .expect(200);
    const all = await request(app)
      .get('/api/v1/habits?includeArchived=true')
      .expect(200);
    expect(all.body.data.find((item) => item.id === habit.id).archived).toBe(true);

    await request(app).delete(`/api/v1/habits/${habit.id}`).expect(204);
  });
});

describe('notes API', () => {
  it('creates, searches, pins and deletes a note', async () => {
    const created = await request(app)
      .post('/api/v1/notes')
      .send({
        title: 'Architecture decisions',
        content: 'Keep the API layered and validate every request body.',
        isPinned: true,
      })
      .expect(201);
    const note = created.body.data;
    expect(note.content).toContain('layered');

    const list = await request(app).get('/api/v1/notes?search=Architecture').expect(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].isPinned).toBe(true);
    expect(list.body.data[0].content.length).toBeLessThanOrEqual(220);

    const pinnedOnly = await request(app).get('/api/v1/notes?pinned=true').expect(200);
    expect(pinnedOnly.body.data).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/v1/notes/${note.id}`)
      .send({ isPinned: false, content: 'Updated content.' })
      .expect(200);
    expect(updated.body.data.isPinned).toBe(false);
    expect(updated.body.data.content).toBe('Updated content.');

    await request(app).delete(`/api/v1/notes/${note.id}`).expect(204);
    const afterDelete = await request(app).get('/api/v1/notes').expect(200);
    expect(afterDelete.body.data).toHaveLength(0);
  });
});

describe('calendar and dashboard API', () => {
  it('aggregates every module into the calendar and dashboard', async () => {
    const project = await request(app)
      .post('/api/v1/projects')
      .send({ name: 'Calendar project', deadline: today, status: 'ACTIVE' })
      .expect(201);
    const goal = await request(app)
      .post('/api/v1/goals')
      .send({ title: 'Calendar goal', targetDate: today, status: 'ACTIVE' })
      .expect(201);
    const subject = await request(app)
      .post('/api/v1/study/subjects')
      .send({ name: 'Calendar subject', examDate: today })
      .expect(201);
    await request(app)
      .post('/api/v1/tasks')
      .send({ title: 'Calendar task', dueDate: today })
      .expect(201);
    await request(app)
      .post('/api/v1/milestones')
      .send({ title: 'Calendar milestone', dueDate: today, projectId: project.body.data.id })
      .expect(201);
    await request(app).post('/api/v1/habits').send({ name: 'Calendar habit' }).expect(201);
    await request(app)
      .post('/api/v1/notes')
      .send({ title: 'Calendar note', content: 'Dashboard note preview.' })
      .expect(201);

    const calendar = await request(app)
      .get(`/api/v1/calendar?from=${today}&to=${today}`)
      .expect(200);
    const types = new Set(calendar.body.data.items.map((item) => item.type));
    expect(types).toEqual(new Set(['task', 'project', 'goal', 'exam', 'milestone']));
    expect(calendar.body.data.counts[today]).toBe(5);

    const dashboard = await request(app).get('/api/v1/dashboard').expect(200);
    const data = dashboard.body.data;
    expect(data.context.today).toBe(today);
    expect(data.tasks.todayCount).toBe(1);
    expect(data.tasks.today[0].title).toBe('Calendar task');
    expect(data.projectCount).toBe(1);
    expect(data.goalCount).toBe(1);
    expect(data.habits).toHaveLength(1);
    expect(data.study.subjectCount).toBe(1);
    expect(data.notes.count).toBe(1);
    expect(data.notes.recent[0].title).toBe('Calendar note');
    expect(data.deadlines.length).toBeGreaterThanOrEqual(5);
    expect(typeof data.finance.balanceCents).toBe('number');
    expect(data.habitsOverview.activeCount).toBe(1);
  });
});
