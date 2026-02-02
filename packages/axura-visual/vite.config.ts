import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import dts from 'vite-plugin-dts';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    dts({
      insertTypesEntry: true,
      tsconfigPath: './tsconfig.json',
      outDir: './dist',
      rollupTypes: false,
    }),
  ],
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/index.ts'),
      name: 'AxuraVisual',
      fileName: (format) => `axura-visual.${format}.js`
    },
    rollupOptions: {
      external: ['react', 'react-dom', '@axura/schema', '@axura/renderer-pixi'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          '@axura/renderer-pixi': 'AxuraRendererPixi'
        }
      }
    }
  }
});
