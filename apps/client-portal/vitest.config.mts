import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsconfig.json keeps JSX as it is, for Next.js to compile.
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@': resolve(__dirname, 'src') } },
  test: { include: ['src/**/*.spec.ts'] },
});
