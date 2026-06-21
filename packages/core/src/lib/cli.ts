#!/usr/bin/env node
import cac from 'cac';
import { utils } from './utils/utils.root.js';
import { globalConfig } from './config.js';
import { cache } from './ast/ast.root.js';

import path from 'node:path';

const cli = cac('krya');

/*
  Function wrapper for commands, like a middleware
*/
function c(
  body: (cnf: typeof globalConfig, ...args: unknown[]) => Promise<void>,
  {
    kryacoreShouldBeInitialized = true,
  }: { kryacoreShouldBeInitialized?: boolean } = {},
) {
  return async (...args: unknown[]) => {
    try {
      if (!utils.folder.isInitialized() && kryacoreShouldBeInitialized)
        throw new Error('Lib is not initialized, run krya init first');
      await globalConfig.read();
      await body(globalConfig, ...args);
    } catch (err) {
      console.log((err as Error).message);
      process.exit(1);
    }
  };
}

cli.command('init', 'Inits kryacore framework and plugins').action(
  c(
    async () => {
      console.log('🏗️  Initializing KryaCore folders...');
      await utils.folder.initFrameworkFolder();
      console.log('✅ .kryacore folder created successfully!');
    },
    { kryacoreShouldBeInitialized: false },
  ),
);

cli.command('buildCacheMap', 'Builds cache map').action(
  c(async (cnf) => {
    console.log('🏗️  Building cache map');

    const result = await cache.hashCodebase(
      path.join(process.cwd(), cnf.getValue('baseUrl')),
    );

    console.log(JSON.stringify(result));
  }),
);

cli.help();
cli.parse();
