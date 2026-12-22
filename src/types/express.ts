import type { Request } from 'express';
import type { z } from 'zod';

import type { UserDto } from '../schemas';

export interface RequestValidationSchema {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
}

export type TypedRequest<
  T extends {
    params?: unknown;
    body?: unknown;
    query?: unknown;
  } = Record<string, never>,
> = Request<
  T extends { params: infer P } ? P : Request['params'],
  unknown,
  T extends { body: infer B } ? B : unknown,
  T extends { query: infer Q } ? Q : Request['query']
>;

export type ValidatedRequest<T extends RequestValidationSchema> = TypedRequest<{
  params: T extends { params: z.ZodType } ? z.infer<T['params']> : Request['params'];
  body: T extends { body: z.ZodType } ? z.infer<T['body']> : unknown;
  query: T extends { query: z.ZodType } ? z.infer<T['query']> : Request['query'];
}>;

export type AuthenticatedRequest<T extends Request = Request> = T & {
  user?: UserDto;
};
