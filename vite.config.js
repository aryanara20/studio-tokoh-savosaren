import { defineConfig } from 'vite';
// base relatif: hasil build bisa ditaruh di subfolder mana pun.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
