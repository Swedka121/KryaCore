#!/usr/bin/env node
import cac from 'cac';
import { utils } from './utils/utils.root.js';
import { globalConfig } from './config.js';
import { globalPluginManager } from './plugin/pluginManager.js';
import { globalLogger } from './logger.js';
import { LibError } from './libError.js';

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
        throw new LibError('Lib is not initialized, run krya init first');

      if (kryacoreShouldBeInitialized) {
        await globalConfig.read();
        await globalPluginManager.mount();
      }

      await body(globalConfig, ...args);
    } catch (err) {
      globalLogger.info((err as Error).message);
      process.exit(1);
    }
  };
}

cli.command('init', 'Inits kryacore framework and plugins').action(
  c(
    async () => {
      globalLogger.info('🏗️  Initializing KryaCore folders...');
      await utils.folder.initFrameworkFolder();
      globalLogger.info('✅ .kryacore folder created successfully!');
    },
    { kryacoreShouldBeInitialized: false },
  ),
);

cli.command('run', 'Runs plugins system').action(
  c(async () => {
    await globalPluginManager.preAnalyse();
    await globalPluginManager.analyse();
    await globalPluginManager.afterAnalyse();
  }),
);

cli.command('error', 'Throws error').action(
  c(async () => {
    throw new LibError({
      meow: {
        meow: 'hello',
        number: 123,
        array: [{ o: 'o' }, { o: 'i' }],
        hello: { hello: 'hello', null: null, undefined: undefined },
      },
    });
  }),
);

cli.help();
cli.parse();
