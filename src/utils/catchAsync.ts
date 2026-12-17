import type { Request, Response, NextFunction, RequestHandler } from 'express';

const catchAsync = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((err: unknown) => { next(err); });
  };
};

export default catchAsync;
