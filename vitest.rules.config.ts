import { defineConfig } from 'vitest/config';
// Needs the Firestore emulator: run through `npm run test:rules`.
export default defineConfig({ test: { include: ['tests/rules/**/*.test.ts'], testTimeout: 20000, fileParallelism: false } });
