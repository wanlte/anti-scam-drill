import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  // Vitest 4: poolOptions 已提升为顶层选项
  pool: 'forks',
  singleFork: true,

  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['**/node_modules/**', '**/.next/**', '**/dist/**'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
});
