import express from 'express';
import { globalLogger } from './logger';
import { globalConfig } from './config';
import { folder } from './utils/frameworkFolder.utils';
import { globalPluginManager } from './plugin/pluginManager';

const server = express();
server.use(express.json());

function start(port: number) {
  server.listen(port, async (err) => {
    if (err) return start(port + 1);

    try {
      // Set up logger
      globalLogger.info(`Listening on port: ${port}`);

      // Server main pipeline initialization
      await globalConfig.read();

      if (!folder.isInitialized()) {
        await folder.initFrameworkFolder();
      }

      await globalPluginManager.mount();

      // Create lockfile for cli
      await folder.createServerLockfile(port);

      const cleanup = () => {
        folder.deleteServerLockfile();
        process.exit(0);
      };

      process.on('exit', folder.deleteServerLockfile);
      process.on('SIGINT', cleanup);
      process.on('SIGTERM', cleanup);
    } catch (error) {
      globalLogger.error('Failed to initialize server pipeline:', error);
      process.exit(1);
    }
  });
}

start(13773);
