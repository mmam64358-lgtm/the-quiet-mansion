import { defineConfig } from 'vite';

// base './' makes the build work on GitHub Pages (any repo name) and when opened from a sub-folder.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
  server: { host: true, port: 5173 },
});
