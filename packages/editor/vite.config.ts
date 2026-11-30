import { defineConfig } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const here = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // В dev-режиме импортируем исходники движка — пересборка не нужна.
      '@anim/engine': resolve(here, '../engine/src/index.ts'),
      '@': resolve(here, 'src'),
    },
  },
  server: {
    port: 3000,
    open: true,
  },
});
