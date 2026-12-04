// @ts-nocheck  — vite/vitest 类型定义可能与 Next 16 冲突，跳过
import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    pool: 'forks',
    singleFork: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['**/node_modules/**', '**/.next/**', '**/dist/**'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
});
