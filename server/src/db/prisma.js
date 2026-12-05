import { env } from '../config/env.js';

const isPostgres =
  env.DATABASE_URL.startsWith('postgresql://') ||
  env.DATABASE_URL.startsWith('postgres://');
const clientModule = isPostgres
  ? await import('../../generated/postgresql/index.js')
  : await import('@prisma/client');
const { PrismaClient } = clientModule;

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
