import winston, { createLogger, format } from 'winston';
import Transport from 'winston-transport';
import { utils } from './utils/utils.root';
import path from 'node:path';
import { globalConfig } from './config';

export type TLogSendFun = (info: unknown) => void;

const buffer: unknown[] = [];
const MAX_BUFFER = 500;

const senders = new Set<TLogSendFun>();
export function connectLog(send: TLogSendFun) {
  senders.add(send);
  buffer.forEach(send);
}
export function disconnectLog(send: TLogSendFun) {
  senders.delete(send);
}

class CliTransporter extends Transport {
  constructor(opts: winston.transport.TransportStreamOptions | undefined) {
    super(opts);
  }

  override log(info: any, next: () => void) {
    setImmediate(() => {
      this.emit('logged', info);
    });

    buffer.push(info);
    if (buffer.length > MAX_BUFFER) {
      buffer.shift();
    }

    senders.forEach((send: TLogSendFun) => {
      try {
        send(info);
      } catch (err) {
        console.error(info, err);
      }
    });

    next();
  }
}

export function mountFileTransporter() {
  globalLogger.add(
    new winston.transports.File({
      filename: `log_${globalConfig.getValue('saveLogs') ? Date.now() : 'latest'}.log`,
      dirname: path.join(utils.folder.getFrameworkFolderPath(), 'logs'),
    }),
  );
}

export const globalLogger = createLogger({
  defaultMeta: { lib: true, app: 'kryacore' },
  transports: [new winston.transports.Console(), new CliTransporter({})],
  format: format.combine(
    format.colorize({ all: true }),
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.printf(({ level, message, timestamp, app, pluginName }) => {
      return `[${app}${pluginName ? `:${pluginName}` : ''}] ${timestamp} ${level}: ${message}`;
    }),
  ),
});
