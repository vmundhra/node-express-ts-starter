import type { Request, Response, NextFunction } from 'express';
import httpStatus from 'http-status';

import ApiError from '../utils/ApiError';

interface ZodValidationSchema {
  params?: unknown;
  query?: unknown;
  body?: unknown;
}

const validate =
  (schema: ZodValidationSchema) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const validations: {
      schema: unknown;
      data: unknown;
      key: 'params' | 'query' | 'body';
    }[] = [];

    if (schema.params) {
      validations.push({
        schema: schema.params,
        data: req.params,
        key: 'params',
      });
    }
    if (schema.query) {
      validations.push({ schema: schema.query, data: req.query, key: 'query' });
    }
    if (schema.body) {
      validations.push({ schema: schema.body, data: req.body, key: 'body' });
    }

    for (const { schema: s, data, key } of validations) {
      // Use type assertion for Zod v4 compatibility
      const zodSchema = s as {
        safeParse: (
          data: unknown,
        ) => { success: true; data: unknown } | { success: false; error: { issues: { message: string }[] } };
      };
      const result = zodSchema.safeParse(data);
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
