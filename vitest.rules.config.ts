import { defineConfig } from 'vitest/config';

// Needs the Firestore emulator; run with "npm run test:rules".
export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], fileParallelism: false },
});
