import { z } from 'zod';

import { password } from './custom.validation';

const register = {
  body: z.object({
    email: z.email(),
    password,
    name: z.string(),
  }),
};
type RegisterUserBody = z.infer<typeof register.body>;

const login = {
  body: z.object({
    email: z.email(),
    password: z.string(),
  }),
};
type LoginUserBody = z.infer<typeof login.body>;

const logout = {
  body: z.object({
    refreshToken: z.string(),
  }),
};
type LogoutUserBody = z.infer<typeof logout.body>;

const refreshTokens = {
  body: z.object({
    refreshToken: z.string(),
  }),
};
type RefreshTokensBody = z.infer<typeof refreshTokens.body>;

const forgotPassword = {
  body: z.object({
    email: z.email(),
  }),
};
type ForgotPasswordBody = z.infer<typeof forgotPassword.body>;

const resetPassword = {
  query: z.object({
    token: z.string(),
  }),
  body: z.object({
    password,
  }),
};
interface ResetPasswordRequest {
  query: z.infer<typeof resetPassword.query>;
  body: z.infer<typeof resetPassword.body>;
}

const verifyEmail = {
  query: z.object({
    token: z.string(),
  }),
};
type VerifyEmailQuery = z.infer<typeof verifyEmail.query>;

export { register, login, logout, refreshTokens, forgotPassword, resetPassword, verifyEmail };
export type {
  RegisterUserBody,
  LoginUserBody,
  LogoutUserBody,
  RefreshTokensBody,
  ForgotPasswordBody,
  ResetPasswordRequest,
  VerifyEmailQuery,
};
