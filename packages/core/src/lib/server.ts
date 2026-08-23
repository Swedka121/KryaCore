import express, { Router } from 'express';
import {
  connectLog,
  disconnectLog,
  globalLogger,
  mountFileTransporter,
  TLogSendFun,
} from './logger';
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

      mountFileTransporter();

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

server.post('/kill', (req, res) => {
  res.json({ success: true, message: 'Server is stopping...' });

  setTimeout(() => {
    process.exit(0);
  }, 100);
});

const apiV1 = Router();

apiV1.get('/logs/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  globalLogger.info('New logger client added');

  const send: TLogSendFun = (info) =>
    res.write(`data: ${JSON.stringify(info)}\n\n`);

  const heartbeat = setInterval(() => {
    res.write(`: ping`);
  }, 15000);

  connectLog(send);

  const disconnect = () => {
    clearInterval(heartbeat);
    disconnectLog(send);
    globalLogger.info('Logger client disconnected');
  };

  res.on('close', disconnect);
  res.on('error', disconnect);
  res.on('end', disconnect);
});

apiV1.get('/ping', (req, res) => {
  res.send('Pong!').status(200);
});

server.use('/api/v1', apiV1);

start(13773);
