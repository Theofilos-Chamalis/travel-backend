import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: './test/database.ts',
    fileParallelism: false,
    hookTimeout: 60_000,
  },
});
