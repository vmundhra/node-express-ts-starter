import { z } from 'zod';

import { password } from './custom.validation';

// Validates the 3-part base64url JWT structure
const token = z.jwt({ alg: 'HS256' });

const register = {
  body: z.object({
    email: z.email(),
    password,
    name: z.string(),
  }),
};

const login = {
  body: z.object({
    email: z.email(),
    password: z.string(),
  }),
};

const logout = {
  body: z.object({
    refreshToken: token,
  }),
};

const refreshTokens = {
  body: z.object({
    refreshToken: token,
  }),
};

const forgotPassword = {
  body: z.object({
    email: z.email(),
  }),
};

const resetPassword = {
  query: z.object({
    token,
  }),
  body: z.object({
    password,
  }),
};

const verifyEmail = {
  query: z.object({
    token,
  }),
};

export { register, login, logout, refreshTokens, forgotPassword, resetPassword, verifyEmail };
