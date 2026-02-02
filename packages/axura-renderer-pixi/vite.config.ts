import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import path from 'path';

export default defineConfig({
  plugins: [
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
      name: 'AxuraRendererPixi',
      fileName: (format) => `index.${format}.js`
    },
    rollupOptions: {
      external: ['pixi.js', 'zustand', 'gsap', '@axura/schema'],
      output: {
        globals: {
          'pixi.js': 'PIXI',
          'zustand': 'zustand',
          'gsap': 'gsap',
          '@axura/schema': 'AxuraSchema'
        }
      }
    }
  }
});
