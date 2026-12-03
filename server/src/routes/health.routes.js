import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { AppError } from '../utils/AppError.js';

export const healthRouter = Router();

healthRouter.get('/', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    throw new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'The local database is not reachable.',
    );
  }

  res.json({
    data: {
      status: 'ok',
      database: 'ok',
      version: '0.1.0',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});
