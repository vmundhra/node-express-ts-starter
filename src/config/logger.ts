import { createLogger, format, transports, type Logger } from 'winston';
import config from './config';

const { combine, errors, colorize, uncolorize, splat, printf } = format;

const isDev = config.env === 'development';

// Safely coerce `unknown` metadata fields to strings for strict template literals
const printFormat = printf(({ level, message, stack }) => {
  const formattedOutput = typeof stack === 'string' ? stack : String(message);
  return `${level}: ${formattedOutput}`;
});

const logger: Logger = createLogger({
  level: isDev ? 'debug' : 'info',
  format: combine(errors({ stack: true }), splat(), printFormat, isDev ? colorize({ all: true }) : uncolorize()),

  transports: [
    new transports.Console({
      stderrLevels: ['error'],
    }),
  ],
});

export default logger;
