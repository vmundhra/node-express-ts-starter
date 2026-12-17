abstract class BaseError extends Error {
  isOperational: boolean;

  constructor(message: string, isOperational?: boolean, stack?: string) {
    super(message);

    this.isOperational = isOperational !== false;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export default BaseError;
