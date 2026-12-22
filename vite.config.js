import { defineConfig } from 'vite';

// Loads the add-on modules after main.js: gemini.js (Google Gemini as provider), batch.js ("Generate semua cuplikan" in Galeri Gaya)
// and storyboard.js (storyboard frame by frame in Studio Produksi).
const batchScript = {
  name: 'batch-script',
  transformIndexHtml: () => [
    { tag: 'script', attrs: { type: 'module', src: '/src/gemini.js' }, injectTo: 'body' },
    { tag: 'script', attrs: { type: 'module', src: '/src/batch.js' }, injectTo: 'body' },
    { tag: 'script', attrs: { type: 'module', src: '/src/storyboard.js' }, injectTo: 'body' },
  ],
};

export default defineConfig({
  plugins: [batchScript],
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
});
