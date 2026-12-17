import { Request, Response, NextFunction } from 'express';
import xss from 'xss';

const sanitize = (data: unknown): unknown => {
  if (typeof data === 'string') {
    return xss(data);
  }
  if (Array.isArray(data)) {
    return data.map(sanitize);
  }
  if (data !== null && typeof data === 'object') {
    return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, sanitize(value)]));
  }
  return data;
};

export const xssMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body) {
    req.body = sanitize(req.body);
  }

  const sanitizedParams = sanitize(req.params) as Record<string, string | string[]>;
  Object.entries(sanitizedParams).forEach(([key, value]) => {
    req.params[key] = value;
  });

  const sanitizedQuery = sanitize(req.query);
  Object.defineProperty(req, 'query', {
    value: sanitizedQuery,
    writable: true,
    configurable: true,
    enumerable: true,
  });

  next();
};
