import type { Request, Response } from 'express';
import { z } from 'zod';

import validate from '../../../src/middlewares/validate';

describe('validate middleware', () => {
  test('replaces Express 5 getter-only query with parsed data', () => {
    const req = Object.create({
      get query() {
        return { page: '2' };
      },
    }) as Request;
    const next = jest.fn();

    validate({ query: z.object({ page: z.coerce.number().int().positive() }) })(req, {} as Response, next);

    expect(Object.hasOwn(req, 'query')).toBe(true);
    expect(req.query).toEqual({ page: 2 });
    expect(next).toHaveBeenCalledWith();
  });

  test('passes a bad request error to next for invalid query data', () => {
    const req = Object.create({
      get query() {
        return { page: 'not-a-number' };
      },
    }) as Request;
    const next = jest.fn();

    validate({ query: z.object({ page: z.coerce.number().int().positive() }) })(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    expect(Object.hasOwn(req, 'query')).toBe(false);
  });
});
