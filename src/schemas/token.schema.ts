import { z } from 'zod';

import { tokenTypeSchema } from './common.schema';

/** Single signed token with its expiration timestamp (sent to clients). */
export const authTokenSchema = z.object({
  token: z.string(),
  expires: z.date(),
});

/** Access + refresh token pair returned by register, login, and refresh flows. */
export const authTokensSchema = z.object({
  access: authTokenSchema,
  refresh: authTokenSchema,
});

/** Persisted token record returned by tokenService (never exposes Mongoose TokenDocument). */
export const tokenDtoSchema = z.object({
  id: z.string(),
  token: z.string(),
  userId: z.string(),
  type: tokenTypeSchema,
  expires: z.date(),
  blacklisted: z.boolean(),
});

export type AuthToken = z.infer<typeof authTokenSchema>;
export type AuthTokens = z.infer<typeof authTokensSchema>;
export type TokenDto = z.infer<typeof tokenDtoSchema>;
