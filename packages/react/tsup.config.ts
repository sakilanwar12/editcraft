import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.tsx'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  external: ['react', 'react-dom', '@unieditor/core', '@unieditor/renderer', '@unieditor/styles', '@tiptap/core', '@tiptap/react'],
});
