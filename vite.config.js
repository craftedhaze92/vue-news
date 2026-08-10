import { defineConfig } from 'vite';
import vue2 from '@vitejs/plugin-vue2';

export default defineConfig({
  base: '/vue-news/',
  plugins: [vue2()],
  build: {
    outDir: 'dist',
  },
});
