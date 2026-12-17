import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import httpStatus from 'http-status';

import config from '../config/config';
import logger from '../config/logger';
import { errorTypes, type ErrorType } from '../config/errors';
import ApiError from '../utils/ApiError';
import ServiceError from '../utils/ServiceError';

interface ApiErrorResponse {
  code: number;
  message: string;
  stack?: string;
}

export interface HttpError extends Error {
  statusCode?: number;
}

/**
 * Map a ServiceError type to an HTTP status code. Kept here (HTTP layer) so
 * services never depend on http-status.
 */
const serviceErrorStatusMap: Record<ErrorType, number> = {
  [errorTypes.UNAUTHORIZED]: httpStatus.UNAUTHORIZED,
  [errorTypes.FORBIDDEN]: httpStatus.FORBIDDEN,
  [errorTypes.NOT_FOUND]: httpStatus.NOT_FOUND,
  [errorTypes.BAD_REQUEST]: httpStatus.BAD_REQUEST,
  [errorTypes.CONFLICT]: httpStatus.CONFLICT,
  [errorTypes.INTERNAL]: httpStatus.INTERNAL_SERVER_ERROR,
};

export const errorConverter = (err: Error, _req: Request, _res: Response, next: NextFunction): void => {
  let error = err;
  if (error instanceof ServiceError) {
    const statusCode = serviceErrorStatusMap[error.type];
    const message = error.message;
    error = new ApiError(statusCode, message, error.isOperational, error.stack);
  } else if (!(error instanceof ApiError)) {
    const statusCode =
      (error as HttpError).statusCode ??
      (error instanceof mongoose.Error ? httpStatus.BAD_REQUEST : httpStatus.INTERNAL_SERVER_ERROR);

    const message =
      (error.message || (httpStatus as Record<number, string>)[statusCode]) ?? httpStatus[httpStatus.INTERNAL_SERVER_ERROR];

    error = new ApiError(statusCode, message, false, error.stack);
  }
  next(error);
};

export const errorHandler = (err: ApiError, _req: Request, res: Response, _next: NextFunction): void => {
  let { statusCode, message } = err;
  if (config.env === 'production' && !err.isOperational) {
    statusCode = httpStatus.INTERNAL_SERVER_ERROR;
    message = httpStatus[httpStatus.INTERNAL_SERVER_ERROR];
  }

  res.locals.errorMessage = err.message;

  const response: ApiErrorResponse = {
    code: statusCode,
    message,
    ...(config.env === 'development' && { stack: err.stack }),
  };

  if (config.env === 'development') {
    logger.error(err);
  }

  res.status(statusCode).send(response);
};
