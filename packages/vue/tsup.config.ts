import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  external: ['vue', '@unieditor/core', '@unieditor/renderer', '@unieditor/styles', '@tiptap/core', '@tiptap/vue-3'],
});
