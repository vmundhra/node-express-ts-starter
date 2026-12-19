import type { Request, Response, NextFunction } from 'express';
import httpStatus from 'http-status';
import type { ZodType } from 'zod';

import ApiError from '../utils/ApiError';

type RequestSchema = Partial<Record<'params' | 'query' | 'body', ZodType>>;

const validate =
  (schema: RequestSchema) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    for (const key of ['params', 'query', 'body'] as const) {
      const requestSchema = schema[key];
      if (!requestSchema) {
        continue;
      }

      const result = requestSchema.safeParse(req[key]);
      if (!result.success) {
        const errorMessage = result.error.issues.map((e) => e.message).join(', ');
        next(new ApiError(httpStatus.BAD_REQUEST, errorMessage));
        return;
      }

      if (key === 'query') {
        Object.defineProperty(req, key, {
          value: result.data,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      } else {
        Object.assign(req, { [key]: result.data });
      }
    }

    next();
  };

export default validate;
