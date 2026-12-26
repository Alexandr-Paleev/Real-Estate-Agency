import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@real-estate-agency/db': resolve(
        __dirname,
        '../../libs/shared/db/src/index.ts',
      ),
    },
  },
});
