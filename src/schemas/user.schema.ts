import { z } from 'zod';

import { objectIdSchema, passwordSchema, roleSchema } from './common.schema';

/** Public user representation across service, middleware, and API boundaries (never exposes password). */
export const userDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: roleSchema,
  isEmailVerified: z.boolean(),
});

/** Input for creating a new user (registration or admin creation). */
export const createUserInputSchema = z.object({
  name: z.string(),
  email: z.email(),
  password: passwordSchema,
  role: roleSchema.exactOptional(),
});

/** Input for updating an existing user. */
export const updateUserInputSchema = z.object({
  name: z.string().exactOptional(),
  email: z.email().exactOptional(),
  password: passwordSchema.exactOptional(),
  isEmailVerified: z.boolean().exactOptional(),
});

/** Allowed filter fields when querying users. */
export const userFilterSchema = z.object({
  name: z.string().exactOptional(),
  role: roleSchema.exactOptional(),
});

export const userIdParamSchema = z.object({
  userId: objectIdSchema,
});

export type UserDto = z.infer<typeof userDtoSchema>;
export type CreateUserInput = z.infer<typeof createUserInputSchema>;
export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;
export type UserFilter = z.infer<typeof userFilterSchema>;
