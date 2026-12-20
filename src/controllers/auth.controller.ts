import type { Response } from 'express';
import httpStatus from 'http-status';

import { authService, userService, tokenService, emailService } from '../services';
import type * as authValidation from '../validations/auth.validation';
import type { AuthenticatedRequest } from '../middlewares/auth';
import type { ValidatedRequest } from '../types';
import ApiError from '../utils/ApiError';

// Register handler
const register = async (req: ValidatedRequest<typeof authValidation.register>, res: Response): Promise<void> => {
  const user = await userService.createUser(req.body);
  const tokens = await tokenService.generateAuthTokens(user);
  res.status(httpStatus.CREATED).send({ user, tokens });
};

// Login handler
const login = async (req: ValidatedRequest<typeof authValidation.login>, res: Response): Promise<void> => {
  const { email, password } = req.body;
  const user = await authService.loginUserWithEmailAndPassword(email, password);
  const tokens = await tokenService.generateAuthTokens(user);
  res.send({ user, tokens });
};

// Logout handler
const logout = async (req: ValidatedRequest<typeof authValidation.logout>, res: Response): Promise<void> => {
  await authService.logout(req.body.refreshToken);
  res.status(httpStatus.NO_CONTENT).send();
};

// Refresh tokens handler
const refreshTokens = async (req: ValidatedRequest<typeof authValidation.refreshTokens>, res: Response): Promise<void> => {
  const tokens = await authService.refreshAuth(req.body.refreshToken);
  res.send({ ...tokens });
};

// Forgot password handler
const forgotPassword = async (req: ValidatedRequest<typeof authValidation.forgotPassword>, res: Response): Promise<void> => {
  const resetPasswordToken = await tokenService.generateResetPasswordToken(req.body.email);
  await emailService.sendResetPasswordEmail(req.body.email, resetPasswordToken);
  res.status(httpStatus.NO_CONTENT).send();
};

// Reset password handler
const resetPassword = async (req: ValidatedRequest<typeof authValidation.resetPassword>, res: Response): Promise<void> => {
  await authService.resetPassword(req.query.token, req.body.password);
  res.status(httpStatus.NO_CONTENT).send();
};

// Send verification email handler
const sendVerificationEmail = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  // Access user from request - it's populated by auth middleware
  const user = req.user;
  if (!user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Please authenticate');
  }
  const verifyEmailToken = await tokenService.generateVerifyEmailToken(user);
  await emailService.sendVerificationEmail(user.email, verifyEmailToken);
  res.status(httpStatus.NO_CONTENT).send();
};

// Verify email handler
const verifyEmail = async (req: ValidatedRequest<typeof authValidation.verifyEmail>, res: Response): Promise<void> => {
  await authService.verifyEmail(req.query.token);
  res.status(httpStatus.NO_CONTENT).send();
};

// Export as controller object for route imports
export const authController = {
  register,
  login,
  logout,
  refreshTokens,
  forgotPassword,
  resetPassword,
  sendVerificationEmail,
  verifyEmail,
};
