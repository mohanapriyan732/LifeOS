import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(currentDir, '../../.env');
const localEnvPath = path.resolve(currentDir, '../../../.env.local');

// dotenv does not override variables that already exist. This is important for
// tests, which point DATABASE_URL at a disposable database before loading the app.
dotenv.config({ path: localEnvPath, quiet: true });
dotenv.config({ path: envPath, quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required.')
    .refine(
      (value) =>
        value.startsWith('file:') ||
        value.startsWith('postgresql://') ||
        value.startsWith('postgres://'),
      'DATABASE_URL must use a SQLite or PostgreSQL URL.',
    ),
  LOCAL_USER_EMAIL: z.string().email().default('local@lifeos.local'),
  LOCAL_USER_NAME: z.string().min(1).default('Local User'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('\n');
  console.error(`Invalid environment configuration:\n${details}`);
  process.exit(1);
}

export const env = parsed.data;
export const SERVER_ROOT = path.resolve(currentDir, '../..');
export const CLIENT_DIST = path.resolve(SERVER_ROOT, '../client/dist');
