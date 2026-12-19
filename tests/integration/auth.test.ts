import request from 'supertest';
import httpStatus from 'http-status';
import httpMocks from 'node-mocks-http';
import { addMinutes, subMinutes, addDays } from 'date-fns';
import bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';
import type { Response } from 'express';
import { SignJWT } from 'jose';

import app from '../../src/app';
import config from '../../src/config/config';
import auth from '../../src/middlewares/auth';
import { tokenService, emailService } from '../../src/services';
import ApiError from '../../src/utils/ApiError';
import setupTestDB from '../utils/setupTestDB';
import { User, Token, type UserDocument } from '../../src/models';
import { roleRights } from '../../src/config/roles';
import { tokenTypes } from '../../src/config/tokens';
import { userOne, admin, insertUsers } from '../fixtures/user.fixture';
import { getUserOneAccessToken, getAdminAccessToken } from '../fixtures/token.fixture';
import { authController } from '../../src/controllers/auth.controller';
import { type AuthenticatedRequest } from '../../src/middlewares/auth';

setupTestDB();

describe('Auth routes', () => {
  let userOneAccessToken: string;

  beforeAll(() => {
    userOneAccessToken = getUserOneAccessToken();
  });

  describe('POST /v1/auth/register', () => {
    let newUser: { name: string; email: string; password: string };
    beforeEach(() => {
      newUser = {
        name: faker.person.fullName(),
        email: faker.internet.email().toLowerCase(),
        password: 'password1',
      };
    });

    test('should return 201 and successfully register user if request data is ok', async () => {
      const res = await request(app).post('/v1/auth/register').send(newUser).expect(httpStatus.CREATED);

      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user).toEqual({
        id: expect.anything(),
        name: newUser.name,
        email: newUser.email,
        role: 'user',
        isEmailVerified: false,
      });

      const dbUser = await User.findById(res.body.user.id);
      expect(dbUser).toBeDefined();
      expect(dbUser?.password).not.toBe(newUser.password);
      expect(dbUser).toMatchObject({ name: newUser.name, email: newUser.email, role: 'user', isEmailVerified: false });

      expect(res.body.tokens).toEqual({
        access: { token: expect.anything(), expires: expect.anything() },
        refresh: { token: expect.anything(), expires: expect.anything() },
      });
    });

    test('should return 400 error if email is invalid', async () => {
      newUser.email = 'invalidEmail';

      await request(app).post('/v1/auth/register').send(newUser).expect(httpStatus.BAD_REQUEST);
    });

    test('should return 400 error if email is already used', async () => {
      await insertUsers([userOne]);
      newUser.email = userOne.email;

      await request(app).post('/v1/auth/register').send(newUser).expect(httpStatus.BAD_REQUEST);
    });

    test('should return 400 error if password length is less than 8 characters', async () => {
      newUser.password = 'passwo1';

      await request(app).post('/v1/auth/register').send(newUser).expect(httpStatus.BAD_REQUEST);
    });

    test('should return 400 error if password does not contain both letters and numbers', async () => {
      newUser.password = 'password';

      await request(app).post('/v1/auth/register').send(newUser).expect(httpStatus.BAD_REQUEST);

      newUser.password = '11111111';

      await request(app).post('/v1/auth/register').send(newUser).expect(httpStatus.BAD_REQUEST);
    });
  });

  describe('POST /v1/auth/login', () => {
    test('should return 200 and login user if email and password match', async () => {
      await insertUsers([userOne]);
      const loginCredentials = {
        email: userOne.email,
        password: userOne.password,
      };

      const res = await request(app).post('/v1/auth/login').send(loginCredentials).expect(httpStatus.OK);

      expect(res.body.user).toEqual({
        id: expect.anything(),
        name: userOne.name,
        email: userOne.email,
        role: userOne.role,
        isEmailVerified: userOne.isEmailVerified,
      });

      expect(res.body.tokens).toEqual({
        access: { token: expect.anything(), expires: expect.anything() },
        refresh: { token: expect.anything(), expires: expect.anything() },
      });
    });

    test('should return 401 error if there are no users with that email', async () => {
      const loginCredentials = {
        email: userOne.email,
        password: userOne.password,
      };

      const res = await request(app).post('/v1/auth/login').send(loginCredentials).expect(httpStatus.UNAUTHORIZED);

      expect(res.body).toEqual({ code: httpStatus.UNAUTHORIZED, message: 'Incorrect email or password' });
    });

    test('should return 401 error if password is wrong', async () => {
      await insertUsers([userOne]);
      const loginCredentials = {
        email: userOne.email,
        password: 'wrongPassword1',
      };

      const res = await request(app).post('/v1/auth/login').send(loginCredentials).expect(httpStatus.UNAUTHORIZED);

      expect(res.body).toEqual({ code: httpStatus.UNAUTHORIZED, message: 'Incorrect email or password' });
    });
  });

  describe('POST /v1/auth/logout', () => {
    test('should return 204 if refresh token is valid', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/logout').send({ refreshToken }).expect(httpStatus.NO_CONTENT);

      const dbRefreshTokenDoc = await Token.findOne({ token: refreshToken });
      expect(dbRefreshTokenDoc).toBeNull();
    });

    test('should return 400 error if refresh token is missing from request body', async () => {
      await request(app).post('/v1/auth/logout').send().expect(httpStatus.BAD_REQUEST);
    });

    test('should return 404 error if refresh token is not found in the database', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/logout').send({ refreshToken }).expect(httpStatus.NOT_FOUND);
    });

    test('should return 404 error if refresh token is blacklisted', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH, true);

      await request(app).post('/v1/auth/logout').send({ refreshToken }).expect(httpStatus.NOT_FOUND);
    });
  });

  describe('POST /v1/auth/refresh-tokens', () => {
    test.each([
      ['subject is missing', { type: tokenTypes.REFRESH }, true],
      ['subject is empty', { sub: '', type: tokenTypes.REFRESH }, true],
      ['expiration is missing', { sub: userOne._id.toHexString(), type: tokenTypes.REFRESH }, false],
    ])('should reject a signed refresh token when its %s', async (_description, payload, includeExpiration) => {
      await insertUsers([userOne]);
      const signedToken = new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt();
      if (includeExpiration) {
        signedToken.setExpirationTime('15m');
      }
      const refreshToken = await signedToken.sign(new TextEncoder().encode(config.jwt.secret));
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 200 and new auth tokens if refresh token is valid', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      const res = await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.OK);

      expect(res.body).toEqual({
        access: { token: expect.anything(), expires: expect.anything() },
        refresh: { token: expect.anything(), expires: expect.anything() },
      });

      const dbRefreshTokenDoc = await Token.findOne({ token: res.body.refresh.token }).lean();
      expect(dbRefreshTokenDoc).toMatchObject({
        type: tokenTypes.REFRESH,
        user: userOne._id,
        blacklisted: false,
      });

      const dbRefreshTokenCount = await Token.countDocuments();
      expect(dbRefreshTokenCount).toBe(1);
    });

    test('should return 500 when refresh-token lookup fails operationally', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      jest.spyOn(Token, 'findOne').mockImplementation(() => {
        throw new Error('database unavailable');
      });

      const response = await request(app)
        .post('/v1/auth/refresh-tokens')
        .send({ refreshToken })
        .expect(httpStatus.INTERNAL_SERVER_ERROR);

      expect(response.body).toMatchObject({ code: httpStatus.INTERNAL_SERVER_ERROR });
    });

    test('should return 400 error if refresh token is missing from request body', async () => {
      await request(app).post('/v1/auth/refresh-tokens').send().expect(httpStatus.BAD_REQUEST);
    });

    test('should return 401 error if refresh token is signed using an invalid secret', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(
        userOne._id.toHexString(),
        expires,
        tokenTypes.REFRESH,
        'invalidSecret',
      );
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 if the signed token type does not match its stored type', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.RESET_PASSWORD);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 error if refresh token is not found in the database', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 error if refresh token is blacklisted', async () => {
      await insertUsers([userOne]);
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH, true);

      await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 error if refresh token is expired', async () => {
      await insertUsers([userOne]);
      const expires = subMinutes(new Date(), 1);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 error if user is not found', async () => {
      const expires = addDays(new Date(), config.jwt.refreshExpirationDays);
      const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
      await tokenService.saveToken(refreshToken, userOne._id.toHexString(), expires, tokenTypes.REFRESH);

      await request(app).post('/v1/auth/refresh-tokens').send({ refreshToken }).expect(httpStatus.UNAUTHORIZED);
    });
  });

  describe('POST /v1/auth/forgot-password', () => {
    beforeEach(() => {
      jest.spyOn(emailService.transport, 'sendMail').mockResolvedValue(undefined as never);
    });

    test('should return 204 and send reset password email to the user', async () => {
      await insertUsers([userOne]);
      const sendResetPasswordEmailSpy = jest.spyOn(emailService, 'sendResetPasswordEmail');

      await request(app).post('/v1/auth/forgot-password').send({ email: userOne.email }).expect(httpStatus.NO_CONTENT);

      expect(sendResetPasswordEmailSpy).toHaveBeenCalledWith(userOne.email, expect.any(String));

      const resetPasswordToken = sendResetPasswordEmailSpy.mock.calls[0]![1];
      const dbResetPasswordTokenDoc = await Token.findOne({ token: resetPasswordToken, user: userOne._id });
      expect(dbResetPasswordTokenDoc).toBeDefined();
    });

    test('should return 400 if email is missing', async () => {
      await insertUsers([userOne]);

      await request(app).post('/v1/auth/forgot-password').send().expect(httpStatus.BAD_REQUEST);
    });

    test('should return 404 if email does not belong to any user', async () => {
      await request(app).post('/v1/auth/forgot-password').send({ email: userOne.email }).expect(httpStatus.NOT_FOUND);
    });
  });

  describe('POST /v1/auth/reset-password', () => {
    test('should return 204 and reset the password', async () => {
      await insertUsers([userOne]);
      const expires = addMinutes(new Date(), config.jwt.resetPasswordExpirationMinutes);
      const resetPasswordToken = await tokenService.generateToken(
        userOne._id.toHexString(),
        expires,
        tokenTypes.RESET_PASSWORD,
      );
      await tokenService.saveToken(resetPasswordToken, userOne._id.toHexString(), expires, tokenTypes.RESET_PASSWORD);

      await request(app)
        .post('/v1/auth/reset-password')
        .query({ token: resetPasswordToken })
        .send({ password: 'password2' })
        .expect(httpStatus.NO_CONTENT);

      const dbUser = await User.findById(userOne._id);

      const isPasswordMatch = await bcrypt.compare('password2', dbUser!.password);
      expect(isPasswordMatch).toBe(true);

      const dbResetPasswordTokenCount = await Token.countDocuments({ user: userOne._id, type: tokenTypes.RESET_PASSWORD });
      expect(dbResetPasswordTokenCount).toBe(0);
    });

    test('should return 400 if reset password token is missing', async () => {
      await insertUsers([userOne]);

      await request(app).post('/v1/auth/reset-password').send({ password: 'password2' }).expect(httpStatus.BAD_REQUEST);
    });

    test('should return 401 if reset password token is blacklisted', async () => {
      await insertUsers([userOne]);
      const expires = addMinutes(new Date(), config.jwt.resetPasswordExpirationMinutes);
      const resetPasswordToken = await tokenService.generateToken(
        userOne._id.toHexString(),
        expires,
        tokenTypes.RESET_PASSWORD,
      );
      await tokenService.saveToken(resetPasswordToken, userOne._id.toHexString(), expires, tokenTypes.RESET_PASSWORD, true);

      await request(app)
        .post('/v1/auth/reset-password')
        .query({ token: resetPasswordToken })
        .send({ password: 'password2' })
        .expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 if reset password token is expired', async () => {
      await insertUsers([userOne]);
      const expires = subMinutes(new Date(), 1);
      const resetPasswordToken = await tokenService.generateToken(
        userOne._id.toHexString(),
        expires,
        tokenTypes.RESET_PASSWORD,
      );
      await tokenService.saveToken(resetPasswordToken, userOne._id.toHexString(), expires, tokenTypes.RESET_PASSWORD);

      await request(app)
        .post('/v1/auth/reset-password')
        .query({ token: resetPasswordToken })
        .send({ password: 'password2' })
        .expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 if user is not found', async () => {
      const expires = addMinutes(new Date(), config.jwt.resetPasswordExpirationMinutes);
      const resetPasswordToken = await tokenService.generateToken(
        userOne._id.toHexString(),
        expires,
        tokenTypes.RESET_PASSWORD,
      );
      await tokenService.saveToken(resetPasswordToken, userOne._id.toHexString(), expires, tokenTypes.RESET_PASSWORD);

      await request(app)
        .post('/v1/auth/reset-password')
        .query({ token: resetPasswordToken })
        .send({ password: 'password2' })
        .expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 400 if password is missing or invalid', async () => {
      await insertUsers([userOne]);
      const expires = addMinutes(new Date(), config.jwt.resetPasswordExpirationMinutes);
      const resetPasswordToken = await tokenService.generateToken(
        userOne._id.toHexString(),
        expires,
        tokenTypes.RESET_PASSWORD,
      );
      await tokenService.saveToken(resetPasswordToken, userOne._id.toHexString(), expires, tokenTypes.RESET_PASSWORD);

      await request(app).post('/v1/auth/reset-password').query({ token: resetPasswordToken }).expect(httpStatus.BAD_REQUEST);

      await request(app)
        .post('/v1/auth/reset-password')
        .query({ token: resetPasswordToken })
        .send({ password: 'short1' })
        .expect(httpStatus.BAD_REQUEST);

      await request(app)
        .post('/v1/auth/reset-password')
        .query({ token: resetPasswordToken })
        .send({ password: 'password' })
        .expect(httpStatus.BAD_REQUEST);

      await request(app)
        .post('/v1/auth/reset-password')
        .query({ token: resetPasswordToken })
        .send({ password: '11111111' })
        .expect(httpStatus.BAD_REQUEST);
    });
  });

  describe('POST /v1/auth/send-verification-email', () => {
    beforeEach(() => {
      jest.spyOn(emailService.transport, 'sendMail').mockResolvedValue(undefined as never);
    });

    test('should return 204 and send verification email to the user', async () => {
      await insertUsers([userOne]);
      const sendVerificationEmailSpy = jest.spyOn(emailService, 'sendVerificationEmail');

      await request(app)
        .post('/v1/auth/send-verification-email')
        .set('Authorization', `Bearer ${userOneAccessToken}`)
        .expect(httpStatus.NO_CONTENT);

      expect(sendVerificationEmailSpy).toHaveBeenCalledWith(userOne.email, expect.any(String));

      const verifyEmailToken = sendVerificationEmailSpy.mock.calls[0]![1];
      const dbVerifyEmailToken = await Token.findOne({ token: verifyEmailToken, user: userOne._id });

      expect(dbVerifyEmailToken).toBeDefined();
    });

    test('should return 401 error if access token is missing', async () => {
      await insertUsers([userOne]);

      await request(app).post('/v1/auth/send-verification-email').send().expect(httpStatus.UNAUTHORIZED);
    });
  });

  describe('POST /v1/auth/verify-email', () => {
    test('should return 204 and verify the email', async () => {
      await insertUsers([userOne]);
      const expires = addMinutes(new Date(), config.jwt.verifyEmailExpirationMinutes);
      const verifyEmailToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL);
      await tokenService.saveToken(verifyEmailToken, userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL);

      await request(app)
        .post('/v1/auth/verify-email')
        .query({ token: verifyEmailToken })
        .send()
        .expect(httpStatus.NO_CONTENT);

      const dbUser = await User.findById(userOne._id);

      expect(dbUser!.isEmailVerified).toBe(true);

      const dbVerifyEmailToken = await Token.countDocuments({
        user: userOne._id,
        type: tokenTypes.VERIFY_EMAIL,
      });
      expect(dbVerifyEmailToken).toBe(0);
    });

    test('should return 400 if verify email token is missing', async () => {
      await insertUsers([userOne]);

      await request(app).post('/v1/auth/verify-email').send().expect(httpStatus.BAD_REQUEST);
    });

    test('should return 401 if verify email token is blacklisted', async () => {
      await insertUsers([userOne]);
      const expires = addMinutes(new Date(), config.jwt.verifyEmailExpirationMinutes);
      const verifyEmailToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL);
      await tokenService.saveToken(verifyEmailToken, userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL, true);

      await request(app)
        .post('/v1/auth/verify-email')
        .query({ token: verifyEmailToken })
        .send()
        .expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 if verify email token is expired', async () => {
      await insertUsers([userOne]);
      const expires = subMinutes(new Date(), 1);
      const verifyEmailToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL);
      await tokenService.saveToken(verifyEmailToken, userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL);

      await request(app)
        .post('/v1/auth/verify-email')
        .query({ token: verifyEmailToken })
        .send()
        .expect(httpStatus.UNAUTHORIZED);
    });

    test('should return 401 if user is not found', async () => {
      const expires = addMinutes(new Date(), config.jwt.verifyEmailExpirationMinutes);
      const verifyEmailToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL);
      await tokenService.saveToken(verifyEmailToken, userOne._id.toHexString(), expires, tokenTypes.VERIFY_EMAIL);

      await request(app)
        .post('/v1/auth/verify-email')
        .query({ token: verifyEmailToken })
        .send()
        .expect(httpStatus.UNAUTHORIZED);
    });
  });
});

describe('Auth controller', () => {
  // Direct controller test
  test('should throw 401 if user is missing from request', async () => {
    const generateTokenSpy = jest.spyOn(tokenService, 'generateVerifyEmailToken');
    const sendEmailSpy = jest.spyOn(emailService, 'sendVerificationEmail');
    const req = {} as AuthenticatedRequest;
    const res = {
      status: jest.fn(),
      send: jest.fn(),
    } as unknown as Response;

    await expect(authController.sendVerificationEmail(req, res)).rejects.toThrow('Please authenticate');

    expect(generateTokenSpy).not.toHaveBeenCalled();
    expect(sendEmailSpy).not.toHaveBeenCalled();
    generateTokenSpy.mockRestore();
    sendEmailSpy.mockRestore();
  });
});

describe('Auth middleware', () => {
  let userOneAccessToken: string;
  let adminAccessToken: string;

  beforeAll(() => {
    userOneAccessToken = getUserOneAccessToken();
    adminAccessToken = getAdminAccessToken();
  });

  const generateInvalidPayloadToken = async (payload: Record<string, unknown>): Promise<string> => {
    const secretKey = new TextEncoder().encode(config.jwt.secret);

    return new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('15m').sign(secretKey);
  };

  test('should call next with no errors if access token is valid', async () => {
    await insertUsers([userOne]);
    const req = httpMocks.createRequest({
      headers: { Authorization: `Bearer ${userOneAccessToken}` },
    });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    const authenticatedUser = req.user as UserDocument | undefined;

    expect(next).toHaveBeenCalledWith();
    expect(authenticatedUser).toBeDefined();
    expect(authenticatedUser?._id).toEqual(userOne._id);
  });

  test('should call next with unauthorized error if access token is not found in header', async () => {
    await insertUsers([userOne]);
    const req = httpMocks.createRequest();
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED, message: 'Please authenticate' }),
    );
  });

  test('should call next with unauthorized error if access token is not a valid jwt token', async () => {
    await insertUsers([userOne]);
    const req = httpMocks.createRequest({ headers: { Authorization: 'Bearer randomToken' } });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED, message: 'Please authenticate' }),
    );
  });

  test('should call next with unauthorized error if the token is not an access token', async () => {
    await insertUsers([userOne]);
    const expires = addMinutes(new Date(), config.jwt.accessExpirationMinutes);
    const refreshToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.REFRESH);
    const req = httpMocks.createRequest({ headers: { Authorization: `Bearer ${refreshToken}` } });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED, message: 'Please authenticate' }),
    );
  });

  test('should call next with unauthorized error if access token is generated with an invalid secret', async () => {
    await insertUsers([userOne]);
    const expires = addMinutes(new Date(), config.jwt.accessExpirationMinutes);
    const accessToken = await tokenService.generateToken(
      userOne._id.toHexString(),
      expires,
      tokenTypes.ACCESS,
      'invalidSecret',
    );
    const req = httpMocks.createRequest({ headers: { Authorization: `Bearer ${accessToken}` } });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED, message: 'Please authenticate' }),
    );
  });

  test('should call next with unauthorized error if access token is expired', async () => {
    await insertUsers([userOne]);
    const expires = subMinutes(new Date(), 1);
    const accessToken = await tokenService.generateToken(userOne._id.toHexString(), expires, tokenTypes.ACCESS);
    const req = httpMocks.createRequest({ headers: { Authorization: `Bearer ${accessToken}` } });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED, message: 'Please authenticate' }),
    );
  });

  test('should call next with unauthorized error if user is not found', async () => {
    const req = httpMocks.createRequest({ headers: { Authorization: `Bearer ${userOneAccessToken}` } });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED, message: 'Please authenticate' }),
    );
  });

  test('should call next with forbidden error if user does not have required rights and userId is not in params', async () => {
    await insertUsers([userOne]);
    const req = httpMocks.createRequest({ headers: { Authorization: `Bearer ${userOneAccessToken}` } });
    const next = jest.fn();

    await auth('anyRight')(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: httpStatus.FORBIDDEN, message: 'Forbidden' }));
  });

  test('should call next with no errors if user does not have required rights but userId is in params', async () => {
    await insertUsers([userOne]);
    const req = httpMocks.createRequest({
      headers: { Authorization: `Bearer ${userOneAccessToken}` },
      params: { userId: userOne._id.toHexString() },
    });
    const next = jest.fn();

    await auth('anyRight')(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith();
  });

  test('should call next with no errors if user has required rights', async () => {
    await insertUsers([admin]);
    const req = httpMocks.createRequest({
      headers: { Authorization: `Bearer ${adminAccessToken}` },
      params: { userId: userOne._id.toHexString() },
    });
    const next = jest.fn();

    await auth(...(roleRights.get('admin') ?? []))(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith();
  });

  test('should call next with unauthorized error if access token has no subject', async () => {
    const accessToken = await generateInvalidPayloadToken({
      type: tokenTypes.ACCESS,
    });

    const req = httpMocks.createRequest({
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED }));
  });

  test('should call next with unauthorized error if access token has empty subject', async () => {
    const accessToken = await generateInvalidPayloadToken({
      sub: '',
      type: tokenTypes.ACCESS,
    });

    const req = httpMocks.createRequest({
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED }));
  });

  test('should call next with unauthorized error if access token has no type', async () => {
    const accessToken = await generateInvalidPayloadToken({
      sub: userOne._id.toHexString(),
    });

    const req = httpMocks.createRequest({
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED }));
  });

  test('should call next with unauthorized error if access token has no expiration', async () => {
    const secretKey = new TextEncoder().encode(config.jwt.secret);

    const accessToken = await new SignJWT({
      sub: userOne._id.toHexString(),
      type: tokenTypes.ACCESS,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .sign(secretKey);

    const req = httpMocks.createRequest({
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const next = jest.fn();

    await auth()(req, httpMocks.createResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: httpStatus.UNAUTHORIZED }));
  });
});
