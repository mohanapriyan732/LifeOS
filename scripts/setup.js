import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverDir = path.join(root, 'server');
const envPath = path.join(serverDir, '.env');
const examplePath = path.join(serverDir, '.env.example');

function fail(message) {
  console.error(`\nSetup stopped: ${message}\n`);
  process.exit(1);
}

const [major, minor] = process.versions.node.split('.').map(Number);
const supported =
  (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22;

if (!supported) {
  fail(
    `Node.js ${process.versions.node} is too old. Install Node 20.19+ or Node 22.12+ and run setup again.`,
  );
}

function defaultDatabasePath() {
  if (process.platform === 'win32') {
    const base =
      process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(base, 'LifeOS', 'data', 'lifeos.db');
  }

  if (process.platform === 'darwin') {
    return path.join(
      os.homedir(),
      'Library',
      'Application Support',
      'LifeOS',
      'data',
      'lifeos.db',
    );
  }

  const base =
    process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
  return path.join(base, 'LifeOS', 'data', 'lifeos.db');
}

function databaseUrl(filePath) {
  // A single connection is enough for a local single user and prevents SQLite
  // write-lock contention when the dashboard fetches several endpoints at once.
  return `file:${filePath.replaceAll('\\', '/')}?connection_limit=1`;
}

function run(command) {
  console.log(`\n> ${command}`);
  execSync(command, { cwd: serverDir, stdio: 'inherit', shell: true });
}

console.log('LifeOS setup');
console.log('-------------');

if (!fs.existsSync(envPath)) {
  if (!fs.existsSync(examplePath)) {
    fail('server/.env.example is missing.');
  }

  const databasePath = defaultDatabasePath();
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });

  const template = fs.readFileSync(examplePath, 'utf8');
  if (!/^DATABASE_URL=.*$/m.test(template)) {
    fail('server/.env.example does not contain a DATABASE_URL line.');
  }

  const envFile = template.replace(
    /^DATABASE_URL=.*$/m,
    `DATABASE_URL="${databaseUrl(databasePath)}"`,
  );
  fs.writeFileSync(envPath, envFile, 'utf8');

  console.log(`Created server/.env`);
  console.log(`Database will be stored at: ${databasePath}`);
} else {
  console.log('Using the existing server/.env (not overwritten).');
}

run('npx prisma generate');
run('npx prisma migrate deploy');
run('node prisma/seed.js');

console.log('\nSetup complete.');
console.log('Start the app with: npm run dev');
console.log('Open http://localhost:5173');
