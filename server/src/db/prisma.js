import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

// Reuse one Prisma client in development so file watching does not open a new
// connection pool on every restart.
const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__lifeosPrisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.__lifeosPrisma = prisma;
}
