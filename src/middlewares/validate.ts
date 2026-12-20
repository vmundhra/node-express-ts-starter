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

      Object.assign(req, { [key]: result.data });
    }

    next();
  };

export default validate;
