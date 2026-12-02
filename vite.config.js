import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  base: '/',
  // dev-сервер доступен из локальной сети: коллеги открывают http://<IP этого Mac>:<порт>/
  // (убрать строку — сервер снова только на localhost)
  server: { host: true },
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
