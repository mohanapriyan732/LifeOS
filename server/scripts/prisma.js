import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(currentDir, '..');
dotenv.config({ path: path.join(serverRoot, '.env'), quiet: true });
const prismaCli = path.resolve(
  currentDir,
  '../../node_modules/prisma/build/index.js',
);
const databaseUrl = process.env.DATABASE_URL ?? '';
const isPostgres =
  databaseUrl.startsWith('postgresql://') ||
  databaseUrl.startsWith('postgres://');
const isSqlite = databaseUrl.startsWith('file:');

if (!isPostgres && !isSqlite) {
  console.error(
    'DATABASE_URL must use a PostgreSQL (postgresql://) or SQLite (file:) URL.',
  );
  process.exit(1);
}

const schema = isPostgres
  ? 'prisma/postgresql/schema.prisma'
  : 'prisma/schema.prisma';

try {
  execFileSync(
    process.execPath,
    [prismaCli, ...process.argv.slice(2), '--schema', schema],
    {
      cwd: serverRoot,
      stdio: 'inherit',
    },
  );
} catch (error) {
  if (error.status === null) console.error(error.message);
  process.exit(error.status ?? 1);
}
