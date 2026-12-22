import { z } from 'zod';

import { createUserInputSchema, jwtTokenSchema, passwordSchema } from '../schemas';

const register = {
  body: createUserInputSchema.omit({ role: true }),
};

const login = {
  body: z.object({
    email: z.email(),
    password: z.string(),
  }),
};

const logout = {
  body: z.object({
    refreshToken: jwtTokenSchema,
  }),
};

const refreshTokens = {
  body: z.object({
    refreshToken: jwtTokenSchema,
  }),
};

const forgotPassword = {
  body: z.object({
    email: z.email(),
  }),
};

const resetPassword = {
  query: z.object({
    token: jwtTokenSchema,
  }),
  body: z.object({
    password: passwordSchema,
  }),
};

const verifyEmail = {
  query: z.object({
    token: jwtTokenSchema,
  }),
};

export { register, login, logout, refreshTokens, forgotPassword, resetPassword, verifyEmail };
