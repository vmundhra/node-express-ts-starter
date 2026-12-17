import mongoose from 'mongoose';
import httpStatus from 'http-status';
import httpMocks from 'node-mocks-http';

import { errorConverter, errorHandler, HttpError } from '../../../src/middlewares/error';
import ApiError from '../../../src/utils/ApiError';
import ServiceError from '../../../src/utils/ServiceError';
import config from '../../../src/config/config';
import logger from '../../../src/config/logger';
import { errorTypes, type ErrorType } from '../../../src/config/errors';

describe('Error middlewares', () => {
  describe('Error converter', () => {
    test('should return the same ApiError object it was called with', () => {
      const error = new ApiError(httpStatus.BAD_REQUEST, 'Any error');
      const next = jest.fn();

      errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(error);
    });

    test('should convert an Error to ApiError and preserve its status and message', () => {
      const error = new Error('Any error');
      (error as HttpError).statusCode = httpStatus.BAD_REQUEST;
      const next = jest.fn();

      errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: (error as HttpError).statusCode,
          message: error.message,
          isOperational: false,
        }),
      );
    });

    test('should convert an Error without status to ApiError with status 500', () => {
      const error = new Error('Any error');
      const next = jest.fn();

      errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: httpStatus.INTERNAL_SERVER_ERROR,
          message: error.message,
          isOperational: false,
        }),
      );
    });

    test('should convert an Error without message to ApiError with status 500 and default message', () => {
      const error = new Error();
      const next = jest.fn();

      errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: httpStatus.INTERNAL_SERVER_ERROR,
          message: httpStatus[httpStatus.INTERNAL_SERVER_ERROR],
          isOperational: false,
        }),
      );
    });

    test('should convert a Mongoose error to ApiError with status 400 and preserve its message', () => {
      const error = new mongoose.Error.CastError('name', 'invalid', 'new');
      const next = jest.fn();

      errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: httpStatus.BAD_REQUEST,
          message: error.message,
          isOperational: false,
        }),
      );
    });

    test('should convert a ServiceError to ApiError with the mapped status code', () => {
      const error = new ServiceError(errorTypes.UNAUTHORIZED, 'Please authenticate');
      const next = jest.fn();

      errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: httpStatus.UNAUTHORIZED,
          message: 'Please authenticate',
          isOperational: true,
        }),
      );
    });

    test('should map each ServiceError type to the correct HTTP status code', () => {
      const cases: [ErrorType, number][] = [
        [errorTypes.BAD_REQUEST, httpStatus.BAD_REQUEST],
        [errorTypes.UNAUTHORIZED, httpStatus.UNAUTHORIZED],
        [errorTypes.FORBIDDEN, httpStatus.FORBIDDEN],
        [errorTypes.NOT_FOUND, httpStatus.NOT_FOUND],
        [errorTypes.CONFLICT, httpStatus.CONFLICT],
        [errorTypes.INTERNAL, httpStatus.INTERNAL_SERVER_ERROR],
      ];

      for (const [type, statusCode] of cases) {
        const error = new ServiceError(type, 'message');
        const next = jest.fn();

        errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode }));
      }
    });

    test('should allow custom stack trace', () => {
      const stack = 'Custom stack';
      const error = new ServiceError(errorTypes.BAD_REQUEST, 'Bad request', false, stack);
      const next = jest.fn();

      errorConverter(error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: httpStatus.BAD_REQUEST,
          message: 'Bad request',
          isOperational: false,
          stack: stack,
        }),
      );
    });

    test('should convert any other object to ApiError with status 500 and its message', () => {
      const error = {};
      const next = jest.fn();

      errorConverter(error as Error, httpMocks.createRequest(), httpMocks.createResponse(), next);

      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: httpStatus.INTERNAL_SERVER_ERROR,
          message: httpStatus[httpStatus.INTERNAL_SERVER_ERROR],
          isOperational: false,
        }),
      );
    });

    test('should fall back to INTERNAL_SERVER_ERROR message when error has no message and status code is unrecognized', () => {
      // 1. Create a plain error instance
      const genericError = Object.assign(new Error(''), {
        statusCode: 999,
      });

      // 2. Force an invalid status code so that httpStatus[999] returns undefined
      genericError.statusCode = 999;

      const next = jest.fn();

      // 3. Execute your error converter middleware
      errorConverter(genericError, httpMocks.createRequest(), httpMocks.createResponse(), next);

      // 4. Assert that it fell back to the global default INTERNAL_SERVER_ERROR message
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 999,
          // This string matches whatever httpStatus[httpStatus.INTERNAL_SERVER_ERROR] outputs (e.g., "Internal Server Error")
          message: httpStatus[httpStatus.INTERNAL_SERVER_ERROR],
        }),
      );
    });
  });

  describe('Error handler', () => {
    beforeEach(() => {
      jest
        .spyOn(logger, 'error')
        .mockImplementation(() => logger)
        .mockReturnValue(logger);
    });

    test('should send proper error response and put the error message in res.locals', () => {
      const error = new ApiError(httpStatus.BAD_REQUEST, 'Any error');
      const res = httpMocks.createResponse();
      const sendSpy = jest.spyOn(res, 'send');

      errorHandler(error, httpMocks.createRequest(), res, jest.fn());

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          code: error.statusCode,
          message: error.message,
        }),
      );
      expect(res.locals.errorMessage).toBe(error.message);
    });

    test('should put the error stack in the response if in development mode', () => {
      config.env = 'development';
      const error = new ApiError(httpStatus.BAD_REQUEST, 'Any error');
      const res = httpMocks.createResponse();
      const sendSpy = jest.spyOn(res, 'send');

      errorHandler(error, httpMocks.createRequest(), res, jest.fn());

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          code: error.statusCode,
          message: error.message,
          stack: error.stack,
        }),
      );
      config.env = process.env.NODE_ENV as 'production' | 'development' | 'test';
    });

    test('should send internal server error status and message if in production mode and error is not operational', () => {
      config.env = 'production';
      const error = new ApiError(httpStatus.BAD_REQUEST, 'Any error', false);
      const res = httpMocks.createResponse();
      const sendSpy = jest.spyOn(res, 'send');

      errorHandler(error, httpMocks.createRequest(), res, jest.fn());

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          code: httpStatus.INTERNAL_SERVER_ERROR,
          message: httpStatus[httpStatus.INTERNAL_SERVER_ERROR],
        }),
      );
      expect(res.locals.errorMessage).toBe(error.message);
      config.env = process.env.NODE_ENV as 'production' | 'development' | 'test';
    });

    test('should preserve original error status and message if in production mode and error is operational', () => {
      config.env = 'production';
      const error = new ApiError(httpStatus.BAD_REQUEST, 'Any error');
      const res = httpMocks.createResponse();
      const sendSpy = jest.spyOn(res, 'send');

      errorHandler(error, httpMocks.createRequest(), res, jest.fn());

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          code: error.statusCode,
          message: error.message,
        }),
      );
      expect(res.locals.errorMessage).toBe(error.message);
      config.env = process.env.NODE_ENV as 'production' | 'development' | 'test';
    });
  });
});
