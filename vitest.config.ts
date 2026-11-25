import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { exclude: ['tests/e2e/**', 'tests/rules/**', 'node_modules/**', 'dist/**'] } });
