import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    globalSetup: './tests/global-setup.js',
    globalTeardown: './tests/global-teardown.js',
    setupFiles: ['./tests/setup.js'],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
