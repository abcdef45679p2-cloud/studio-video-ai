import { defineConfig } from 'vite';

// Loads src/batch.js (the "Generate semua cuplikan" bar in Galeri Gaya) after main.js.
const batchScript = {
  name: 'batch-script',
  transformIndexHtml: () => [
    { tag: 'script', attrs: { type: 'module', src: '/src/batch.js' }, injectTo: 'body' },
  ],
};

export default defineConfig({
  plugins: [batchScript],
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
});
