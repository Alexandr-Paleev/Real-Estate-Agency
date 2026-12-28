import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsconfig.json keeps JSX as it is, for Next.js to compile.
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
  test: { include: ['src/**/*.spec.{ts,tsx}'] },
});
