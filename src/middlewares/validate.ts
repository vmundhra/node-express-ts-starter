import type { Request, Response, NextFunction } from 'express';
import httpStatus from 'http-status';

import type { RequestValidationSchema } from '../types';
import ApiError from '../utils/ApiError';

const VALIDATION_KEYS = ['params', 'query', 'body'] as const;

const validate =
  (schema: RequestValidationSchema) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    for (const key of VALIDATION_KEYS) {
      const zodSchema = schema[key];
      if (!zodSchema) {
        continue;
      }

      const result = zodSchema.safeParse(req[key]);
      if (!result.success) {
        const errorMessage = result.error.issues.map((e) => e.message).join(', ');
        next(new ApiError(httpStatus.BAD_REQUEST, errorMessage));
        return;
      }

      /*
       * Express v5 req.query is getter-only by default.
       * Validation may turn ?page=2 into the number 2, but assigning directly to req.query can fail.
       * Replace that property explicitly after parsing
       */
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
