import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@axura/visual': path.resolve(__dirname, '../../packages/axura-visual/src/index.ts')
    },
  },
  server: {
    port: 3000
  }
});