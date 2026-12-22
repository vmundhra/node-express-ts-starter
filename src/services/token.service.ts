import { SignJWT, jwtVerify } from 'jose';
import { addMinutes, addDays, getUnixTime } from 'date-fns';
import { Types } from 'mongoose';

import config from '../config/config';
import * as userService from './user.service';
import { Token, type TokenDocument } from '../models';
import ServiceError from '../utils/ServiceError';
import { tokenTypes, type TokenType } from '../config/tokens';
import { errorTypes } from '../config/errors';
import { authTokensSchema, tokenDtoSchema, type AuthTokens, type TokenDto } from '../schemas';

const toTokenDto = (tokenDoc: TokenDocument): TokenDto =>
  tokenDtoSchema.parse({
    id: tokenDoc.id,
    token: tokenDoc.token,
    userId: tokenDoc.user.toString(),
    type: tokenDoc.type,
    expires: tokenDoc.expires,
    blacklisted: tokenDoc.blacklisted,
  });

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

const saveToken = async (
  token: string,
  userId: string,
  expires: Date,
  type: TokenType,
  blacklisted = false,
): Promise<TokenDto> => {
  const tokenDoc = await Token.create({
    user: new Types.ObjectId(userId), // fix for eslint error @typescript-eslint/no-unsafe-class-instance-assignment
    token,
    type,
    blacklisted,
    expires,
  });
  return toTokenDto(tokenDoc);
};

const verifyToken = async (token: string, type: TokenType): Promise<TokenDto> => {
  const secret = new TextEncoder().encode(config.jwt.secret);
  const { payload } = (await jwtVerify(token, secret)) as {
    payload: { sub: string; type: TokenType };
  };
  const tokenDoc = await Token.findOne({
    token,
    type,
    user: payload.sub,
    blacklisted: false,
  });
  if (!tokenDoc) {
    throw new Error('Token not found');
  }
  return toTokenDto(tokenDoc);
};

const revokeToken = async (token: string, type: TokenType): Promise<void> => {
  const tokenDoc = await Token.findOne({
    token,
    type,
    blacklisted: false,
  });
  if (!tokenDoc) {
    throw new ServiceError(errorTypes.NOT_FOUND, 'Not found');
  }
  await tokenDoc.deleteOne();
};

const deleteTokenById = async (tokenId: string): Promise<void> => {
  await Token.findByIdAndDelete(tokenId);
};

const deleteUserTokens = async (userId: string, type: TokenType): Promise<void> => {
  await Token.deleteMany({ user: userId, type });
};

const generateAuthTokens = async (userId: string): Promise<AuthTokens> => {
  const accessTokenExpires = addMinutes(new Date(), config.jwt.accessExpirationMinutes);
  const accessToken = await generateToken(userId, accessTokenExpires, tokenTypes.ACCESS);

  const refreshTokenExpires = addDays(new Date(), config.jwt.refreshExpirationDays);
  const refreshToken = await generateToken(userId, refreshTokenExpires, tokenTypes.REFRESH);
  await saveToken(refreshToken, userId, refreshTokenExpires, tokenTypes.REFRESH);

  return authTokensSchema.parse({
    access: {
      token: accessToken,
      expires: accessTokenExpires,
    },
    refresh: {
      token: refreshToken,
      expires: refreshTokenExpires,
    },
  });
};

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

const generateVerifyEmailToken = async (userId: string): Promise<string> => {
  const expires = addMinutes(new Date(), config.jwt.verifyEmailExpirationMinutes);
  const verifyEmailToken = await generateToken(userId, expires, tokenTypes.VERIFY_EMAIL);
  await saveToken(verifyEmailToken, userId, expires, tokenTypes.VERIFY_EMAIL);
  return verifyEmailToken;
};

export {
  generateToken,
  saveToken,
  verifyToken,
  revokeToken,
  deleteTokenById,
  deleteUserTokens,
  generateAuthTokens,
  generateResetPasswordToken,
  generateVerifyEmailToken,
};

// Export as service object for controller use
export const tokenService = {
  generateToken,
  saveToken,
  verifyToken,
  revokeToken,
  deleteTokenById,
  deleteUserTokens,
  generateAuthTokens,
  generateResetPasswordToken,
  generateVerifyEmailToken,
};
