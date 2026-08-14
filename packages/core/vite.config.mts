/// <reference types='vitest' />
// @ts-ignore
import { defineConfig } from 'vite';

export default defineConfig(() => ({
  // @ts-ignore
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/packages/core',
  // Uncomment this if you are using workers.
  // worker: {
  //  plugins: [],
  // },
  // Configuration for building your library.
  // See: https://vite.dev/guide/build.html#library-mode
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    lib: {
      entry: { index: 'src/index.ts', server: 'src/lib/server.ts' },
      name: '@kryacore/core',
      fileName: (format, entryName) => `${entryName}.js`,
      formats: ['es' as const],
    },
    ssr: true,
    rolldownOptions: {
      external: [
        'node:path',
        'node:fs',
        'node:fs/promises',
        'node:util',
        'winston',
        'jiti',
        'typescript',
        'node:os',
        'ts-morph',
      ],
    },
  },
}));
