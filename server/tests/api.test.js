import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/db/prisma.js';
import { seedDatabase } from '../prisma/seed-data.js';

async function seedTestUser() {
  await seedDatabase(prisma);
  return prisma.user.findUniqueOrThrow({
    where: { email: 'test@lifeos.local' },
  });
}

beforeEach(async () => {
  // Deleting the user cascades settings, categories and all future user data.
  // This keeps every test independent while using a disposable database.
  await prisma.user.deleteMany();
  await seedTestUser();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/v1/health', () => {
  it('reports API and database status', async () => {
    const response = await request(app).get('/api/v1/health').expect(200);

    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.database).toBe('ok');
    expect(response.body.data.version).toBe('0.1.0');
  });
});

describe('settings API', () => {
  it('returns the local account and default settings', async () => {
    const response = await request(app).get('/api/v1/settings').expect(200);

    expect(response.body.data.user.name).toBe('Test User');
    expect(response.body.data.user.email).toBe('test@lifeos.local');
    expect(response.body.data.settings.currency).toBe('USD');
    expect(response.body.data.settings.weekStartsOn).toBe(1);
    expect(response.body.data.settings.theme).toBe('light');
    expect(response.body.data.settings.dashboardSections.todayTasks).toBe(true);
  });

  it('updates and persists settings in the database', async () => {
    const response = await request(app)
      .patch('/api/v1/settings')
      .send({
        displayName: 'Ada Lovelace',
        currency: 'INR',
        weekStartsOn: 0,
        dashboardSections: { financeOverview: false },
      })
      .expect(200);

    expect(response.body.data.user.name).toBe('Ada Lovelace');
    expect(response.body.data.settings.currency).toBe('INR');
    expect(response.body.data.settings.weekStartsOn).toBe(0);
    expect(response.body.data.settings.dashboardSections.financeOverview).toBe(
      false,
    );

    const storedUser = await prisma.user.findUniqueOrThrow({
      where: { email: 'test@lifeos.local' },
    });
    const storedSettings = await prisma.applicationSettings.findUniqueOrThrow({
      where: { userId: storedUser.id },
    });

    expect(storedUser.name).toBe('Ada Lovelace');
    expect(storedSettings.currency).toBe('INR');
    expect(storedSettings.weekStartsOn).toBe(0);

    const secondRead = await request(app).get('/api/v1/settings').expect(200);
    expect(secondRead.body.data.user.name).toBe('Ada Lovelace');
    expect(secondRead.body.data.settings.currency).toBe('INR');
  });

  it('rejects invalid currency and week start values', async () => {
    const response = await request(app)
      .patch('/api/v1/settings')
      .send({ currency: 'NOPE', weekStartsOn: 3 })
      .expect(422);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.fields.currency).toBeTruthy();
    expect(response.body.error.fields.weekStartsOn).toBeTruthy();
  });

  it('rejects an invalid time zone', async () => {
    const response = await request(app)
      .patch('/api/v1/settings')
      .send({ timezone: 'Mars/Olympus_Mons' })
      .expect(422);

    expect(response.body.error.fields.timezone).toBeTruthy();
  });

  it('rejects unknown fields instead of silently ignoring them', async () => {
    const response = await request(app)
      .patch('/api/v1/settings')
      .send({ isAdmin: true })
      .expect(422);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an empty update', async () => {
    const response = await request(app)
      .patch('/api/v1/settings')
      .send({})
      .expect(422);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns a safe error when the local account is missing', async () => {
    await prisma.user.deleteMany();

    const response = await request(app).get('/api/v1/settings').expect(500);

    expect(response.body.error.code).toBe('LOCAL_USER_MISSING');
    expect(response.body.error.message).toContain('npm run db:seed');
  });
});

describe('request handling', () => {
  it('returns a JSON 404 for unknown API routes', async () => {
    const response = await request(app).get('/api/v1/nope').expect(404);

    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns a safe error for malformed JSON', async () => {
    const response = await request(app)
      .patch('/api/v1/settings')
      .set('Content-Type', 'application/json')
      .send('{"currency":')
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});
