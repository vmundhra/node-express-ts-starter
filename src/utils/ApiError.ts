import BaseError from './BaseError';

class ApiError extends BaseError {
  statusCode: number;

  constructor(statusCode: number, message: string, isOperational = true, stack = '') {
    super(message, isOperational, stack);
    this.statusCode = statusCode;
  }
}

export default ApiError;
