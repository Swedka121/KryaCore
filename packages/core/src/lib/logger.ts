import winston, { createLogger, format } from 'winston';

export const globalLogger = createLogger({
  defaultMeta: { lib: true, app: 'kryacore' },
  transports: [new winston.transports.Console()],
  format: format.combine(
    format.colorize({ all: true }),
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.printf(({ level, message, timestamp, app }) => {
      return `[${app}] ${timestamp} ${level}: ${message}`;
    }),
  ),
});
