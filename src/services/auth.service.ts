import * as tokenService from './token.service';
import * as userService from './user.service';
import ServiceError from '../utils/ServiceError';
import { tokenTypes } from '../config/tokens';
import { errorTypes } from '../config/errors';
import type { AuthTokens, UserDto } from '../schemas';

const loginUserWithEmailAndPassword = async (email: string, password: string): Promise<UserDto> => {
  const user = await userService.verifyUserCredentials(email, password);
  if (!user) {
    throw new ServiceError(errorTypes.UNAUTHORIZED, 'Incorrect email or password');
  }
  return user;
};

const logout = async (refreshToken: string): Promise<void> => {
  await tokenService.revokeToken(refreshToken, tokenTypes.REFRESH);
};

const refreshAuth = async (refreshToken: string): Promise<AuthTokens> => {
  try {
    const refreshTokenDto = await tokenService.verifyToken(refreshToken, tokenTypes.REFRESH);
    const user = await userService.getUserById(refreshTokenDto.userId);
    if (!user) {
      throw new Error();
    }
    await tokenService.deleteTokenById(refreshTokenDto.id);
    return await tokenService.generateAuthTokens(user.id);
  } catch {
    throw new ServiceError(errorTypes.UNAUTHORIZED, 'Please authenticate');
  }
};

const resetPassword = async (resetPasswordToken: string, newPassword: string): Promise<void> => {
  try {
    const resetPasswordTokenDto = await tokenService.verifyToken(resetPasswordToken, tokenTypes.RESET_PASSWORD);
    const user = await userService.getUserById(resetPasswordTokenDto.userId);
    if (!user) {
      throw new Error();
    }
    await userService.updateUserById(user.id, { password: newPassword });
    await tokenService.deleteUserTokens(user.id, tokenTypes.RESET_PASSWORD);
  } catch {
    throw new ServiceError(errorTypes.UNAUTHORIZED, 'Password reset failed');
  }
};

const verifyEmail = async (verifyEmailToken: string): Promise<void> => {
  try {
    const verifyEmailTokenDto = await tokenService.verifyToken(verifyEmailToken, tokenTypes.VERIFY_EMAIL);
    const user = await userService.getUserById(verifyEmailTokenDto.userId);
    if (!user) {
      throw new Error();
    }
    await tokenService.deleteUserTokens(user.id, tokenTypes.VERIFY_EMAIL);
    await userService.updateUserById(user.id, { isEmailVerified: true });
  } catch {
    throw new ServiceError(errorTypes.UNAUTHORIZED, 'Email verification failed');
  }
};

export { loginUserWithEmailAndPassword, logout, refreshAuth, resetPassword, verifyEmail };

// Export as service object for controller use
export const authService = {
  loginUserWithEmailAndPassword,
  logout,
  refreshAuth,
  resetPassword,
  verifyEmail,
};
