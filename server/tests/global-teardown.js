import fs from 'node:fs';
import { TEST_DB_PATH } from './test-env.js';

export default function globalTeardown() {
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    fs.rmSync(`${TEST_DB_PATH}${suffix}`, { force: true });
  }
}
