import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const TEST_DB_PATH = path
  .resolve(currentDir, '../prisma/test.db')
  .replaceAll('\\', '/');
export const TEST_DATABASE_URL = `file:${TEST_DB_PATH}?connection_limit=1`;

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.LOCAL_USER_EMAIL = 'test@lifeos.local';
process.env.LOCAL_USER_NAME = 'Test User';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
