#!/usr/bin/env node

import { cac } from 'cac';
import path from 'node:path';
import * as fs from 'node:fs';
import { fork } from 'node:child_process';
import fsPr from 'node:fs/promises';
import type { Axios } from 'xior';
import axios from 'xior';
import pkg from '../../package.json' with { type: 'json' };
import { fileURLToPath } from 'node:url';
import { createEventSource } from 'eventsource-client';

const cli = cac('krya');

type commandCallback = (
  serverMetadata: ServerMetadata,
  client: Axios,
  args: string[],
) => Promise<any>;

interface ServerMetadata {
  port: number;
  pid: number;
  timestamp: number;
}

const c = (callback: commandCallback) => {
  return async (...args: any) => {
    try {
      const pathOfLockFile = path.join(
        process.cwd(),
        '.kryacore',
        'server.lock',
      );
      if (!fs.existsSync(pathOfLockFile)) {
        const serverPath = fileURLToPath(
          import.meta.resolve('@kryacore/core/server'),
        );

        const child = fork(serverPath, {
          cwd: args.cwd || process.cwd(),
          detached: true,
          stdio: 'ignore',
        });

        child.unref();
      }

      await new Promise<void>((resolve, reject) => {
        let counter = 0;
        const maxRetries = 50;

        const interval = setInterval(() => {
          if (fs.existsSync(pathOfLockFile)) {
            clearInterval(interval);
            return resolve();
          }

          counter++;
          if (counter >= maxRetries) {
            clearInterval(interval);
            return reject(
              new Error('Timeout: Server failed to create lockfile in time.'),
            );
          }
        }, 100);
      });

      const fileContaining = await fsPr.readFile(pathOfLockFile, 'utf8');
      const serverMetadata: ServerMetadata = JSON.parse(fileContaining);

      const client = axios.create({
        baseURL: `http://localhost:${serverMetadata.port}`,
        headers: {
          'X-CLI-Version': pkg.version,
        },
      });
      await callback(serverMetadata, client, args);
    } catch (err) {
      console.error(err);
      throw err;
    }
  };
};

cli.command('start', 'Start server').action(
  c(async (serverMetadata, client, args) => {
    console.log('Server started. Connecting logs...');

    const es = createEventSource(
      `http://localhost:${serverMetadata.port}/api/v1/logs/stream`,
    );

    for await (const { data } of es) {
      const { message, level } = JSON.parse(data) as {
        message: string;
        level: string;
      };

      console.log(level, message);
    }
  }),
);

cli.command('stop', 'Stop the server').action(
  c(async (serverMetadata, client, args) => {
    const res = await client.post('/kill');
    console.log(res.data.message);

    return 0;
  }),
);

cli.help();
cli.parse();

export default cli;
