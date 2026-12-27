import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@real-estate-agency/db': resolve(
        import.meta.dirname,
        '../../libs/shared/db/src/index.ts',
      ),
    },
  },
});
