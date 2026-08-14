import winston, { createLogger, format } from 'winston';
import { utils } from './utils/utils.root';
import path from 'node:path';

export const globalLogger = createLogger({
  defaultMeta: { lib: true, app: 'kryacore' },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({
      filename: `log_${Date.now()}.log`,
      dirname: path.join(utils.folder.getFrameworkFolderPath(), 'logs'),
    }),
  ],
  format: format.combine(
    format.colorize({ all: true }),
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.printf(({ level, message, timestamp, app }) => {
      return `[${app}] ${timestamp} ${level}: ${message}`;
    }),
  ),
});
