/// <reference types='vitest' />
// @ts-ignore
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import * as path from 'path';
import { chmodSync } from 'node:fs';

export default defineConfig(() => ({
  // @ts-ignore
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/packages/core',
  plugins: [
    dts({
      entryRoot: 'src',
      // @ts-ignore
      tsconfigPath: path.join(import.meta.dirname, 'tsconfig.lib.json'),
    }),
    {
      name: 'make-cli-executable',
      closeBundle() {
        try {
          // @ts-ignore
          const cliPath = path.join(import.meta.dirname, 'dist/cli.js');
          chmodSync(cliPath, '755'); // Надає права читання та виконання (rwxr-xr-x)
          console.log('🚀 CLI permissions set to executable!');
        } catch (err) {
          console.error('❌ Failed to set CLI permissions:', err);
        }
      },
    },
  ],
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    lib: {
      entry: { index: 'src/index.ts', cli: 'src/lib/cli.ts' },
      name: '@kryacore/cli',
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
        'node:os',
      ],
    },
  },
}));
