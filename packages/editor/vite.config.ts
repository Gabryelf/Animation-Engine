// packages/editor/vite.config.ts
import { defineConfig } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { cp, mkdir } from 'fs/promises';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(here, '../../assets');
const DST = resolve(here, 'public/assets');

export default defineConfig({
  // Явный root: Vite всегда смотрит в packages/editor,
  // независимо от того, откуда запущен `npm run dev`.
  root: here,

  plugins: [
    {
      name: 'sync-root-assets',
      async buildStart() {
        // Копируем корневую assets/ в public/assets при каждом старте dev-сервера.
        // force: true перезапишет, если что-то изменилось.
        try {
          await mkdir(DST, { recursive: true });
          await cp(SRC, DST, { recursive: true, force: true });
          console.log('[sync-root-assets] copied', SRC, '→', DST);
        } catch (e) {
          console.warn('[sync-root-assets] skip:', (e as Error).message);
        }
      },
    },
  ],

  resolve: {
    // Один three на всё приложение — убирает "Multiple instances of Three.js".
    dedupe: ['three'],
    alias: {
      '@anim/engine': resolve(here, '../engine/src/index.ts'),
      '@': resolve(here, 'src'),
    },
  },

  server: {
    port: 3000,
    open: true,
  },
});