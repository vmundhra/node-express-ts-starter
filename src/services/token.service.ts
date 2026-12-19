import { SignJWT, errors as joseErrors, jwtVerify, type JWTPayload } from 'jose';
import { addMinutes, addDays, getUnixTime } from 'date-fns';
import { Types } from 'mongoose';

import config from '../config/config';
import * as userService from './user.service';
import { Token, type TokenDocument, type UserDocument } from '../models';
import ServiceError from '../utils/ServiceError';
import { tokenTypes, type TokenType } from '../config/tokens';
import { errorTypes } from '../config/errors';

export interface AuthTokens {
  access: { token: string; expires: Date };
  refresh: { token: string; expires: Date };
}

/**
 * Generate token
 */
const generateToken = async (
  userId: string,
  expires: Date,
  type: TokenType,
  secret: string = config.jwt.secret,
): Promise<string> => {
  const payload = {
    sub: userId,
    iat: getUnixTime(new Date()),
    exp: getUnixTime(expires),
    type,
  };
  const key = new TextEncoder().encode(secret);
  const jwtToken = await new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).sign(key);
  return jwtToken;
};

/**
 * Save a token
 */
const saveToken = async (
  token: string,
  userId: string,
  expires: Date,
  type: TokenType,
  blacklisted = false,
): Promise<TokenDocument> => {
  const tokenDoc = await Token.create({
    user: new Types.ObjectId(userId), // fix for eslint error @typescript-eslint/no-unsafe-class-instance-assignment
    token,
    type,
    blacklisted,
    expires,
  });
  return tokenDoc;
};

/**
 * Verify token and return token doc (or throw an error if it is not valid)
 * @param {string} token
 * @param {TokenType} type
 * @returns {Promise<TokenDocument>}
 */
const verifyToken = async (token: string, type: TokenType): Promise<TokenDocument> => {
  const secret = new TextEncoder().encode(config.jwt.secret);
  let payload: JWTPayload;
  try {
    ({ payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] }));
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) {
      throw new ServiceError(errorTypes.UNAUTHORIZED, 'Please authenticate');
    }
    throw error;
  }

  if (typeof payload.sub !== 'string' || !payload.sub || payload.type !== type || typeof payload.exp !== 'number') {
    throw new ServiceError(errorTypes.UNAUTHORIZED, 'Please authenticate');
  }

  const tokenDoc = await Token.findOne({
    token,
    type,
    user: payload.sub,
    blacklisted: false,
  });
  if (!tokenDoc) {
    throw new ServiceError(errorTypes.UNAUTHORIZED, 'Please authenticate');
  }
  return tokenDoc;
};

/**
 * Generate auth tokens
 * @param {UserDocument} user
 * @returns {Promise<{ access: { token: string; expires: Date }; refresh: { token: string; expires: Date } }>}
 */
const generateAuthTokens = async (user: UserDocument): Promise<AuthTokens> => {
  const accessTokenExpires = addMinutes(new Date(), config.jwt.accessExpirationMinutes);
  const accessToken = await generateToken(user.id, accessTokenExpires, tokenTypes.ACCESS);

  const refreshTokenExpires = addDays(new Date(), config.jwt.refreshExpirationDays);
  const refreshToken = await generateToken(user.id, refreshTokenExpires, tokenTypes.REFRESH);
  await saveToken(refreshToken, user.id, refreshTokenExpires, tokenTypes.REFRESH);

  return {
    access: {
      token: accessToken,
      expires: accessTokenExpires,
    },
    refresh: {
      token: refreshToken,
      expires: refreshTokenExpires,
    },
  };
};

/**
 * Generate reset password token
 * @param {string} email
 * @returns {Promise<string>}
 */
const generateResetPasswordToken = async (email: string): Promise<string> => {
  const user = await userService.getUserByEmail(email);
  if (!user) {
    throw new ServiceError(errorTypes.NOT_FOUND, 'No users found with this email');
  }
  const expires = addMinutes(new Date(), config.jwt.resetPasswordExpirationMinutes);
  const resetPasswordToken = await generateToken(user.id, expires, tokenTypes.RESET_PASSWORD);
  await saveToken(resetPasswordToken, user.id, expires, tokenTypes.RESET_PASSWORD);
  return resetPasswordToken;
};

/**
 * Generate verify email token
 * @param {UserDocument} user
 * @returns {Promise<string>}
 */
const generateVerifyEmailToken = async (user: Pick<UserDocument, 'id'>): Promise<string> => {
  const expires = addMinutes(new Date(), config.jwt.verifyEmailExpirationMinutes);
  const verifyEmailToken = await generateToken(user.id, expires, tokenTypes.VERIFY_EMAIL);
  await saveToken(verifyEmailToken, user.id, expires, tokenTypes.VERIFY_EMAIL);
  return verifyEmailToken;
};

export { generateToken, saveToken, verifyToken, generateAuthTokens, generateResetPasswordToken, generateVerifyEmailToken };

// Export as service object for controller use
export const tokenService = {
  generateToken,
  saveToken,
  verifyToken,
  generateAuthTokens,
  generateResetPasswordToken,
  generateVerifyEmailToken,
};
