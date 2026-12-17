import morgan, { TokenCallbackFn } from 'morgan';
import type { Request, Response } from 'express';
import config from './config';
import logger from './logger';

type MorganResponse = Response & { locals: Record<string, unknown> };

const messageToken: TokenCallbackFn = (_req, res, _arg) => ((res as MorganResponse).locals.errorMessage as string) || '';
morgan.token('message', messageToken);

const getIpFormat = (): string => (config.env === 'production' ? ':remote-addr - ' : '');
const successFormat = `${getIpFormat()}:method :url :status - :response-time ms`;
const errorFormat = `${getIpFormat()}:method :url :status - :response-time ms - message: :message`;

export const successHandler = morgan(successFormat, {
  skip: (_req: Request, res: Response) => res.statusCode >= 400,
  stream: { write: (message) => logger.info(message.trim()) },
});

export const errorHandler = morgan(errorFormat, {
  skip: (_req: Request, res: Response) => res.statusCode < 400,
  stream: { write: (message) => logger.error(message.trim()) },
});
