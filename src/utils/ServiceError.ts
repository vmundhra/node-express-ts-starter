import BaseError from './BaseError';
import { type ErrorType } from '../config/errors';

/**
 * Services throw ServiceError (business concern) and the HTTP layer (errorConverter) maps each type to a status code.
 */

class ServiceError extends BaseError {
  type: ErrorType;

  constructor(type: ErrorType, message: string, isOperational = true, stack = '') {
    super(message, isOperational, stack);
    this.type = type;
  }
}

export default ServiceError;
