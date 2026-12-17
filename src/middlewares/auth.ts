import type { Request, Response, NextFunction } from 'express';
import httpStatus from 'http-status';
import { jwtVerify, type JWTPayload } from 'jose';

import ApiError from '../utils/ApiError';
import config from '../config/config';
import { roleRights } from '../config/roles';
import { User, type UserDocument } from '../models';
import { tokenTypes } from '../config/tokens';

const secretKey = new TextEncoder().encode(config.jwt.secret);

/*
interface AccessTokenPayload extends JWTPayload {
  sub: string;
  type: string;
  exp: number;
}
*/

export interface AuthenticatedRequest extends Request {
  user?: UserDocument;
}

const verifyToken = async (token: string): Promise<JWTPayload> => {
  /*
  const { payload } = await jwtVerify(token, secretKey, {
    algorithms: ['HS256'],
  });
  */
  const { payload } = await jwtVerify(token, secretKey, {
    algorithms: ['HS256'],
  });

  if (
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    typeof payload.type !== 'string' ||
    typeof payload.exp !== 'number'
  ) {
    throw new Error('Invalid token payload');
  }

  return payload;
};

const extractToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  const match = authHeader && /^Bearer\s+(\S+)$/i.exec(authHeader);
  return match?.[1] ?? null;
};

const authenticateRequest = async (req: Request, requiredRights: string[]): Promise<void> => {
  const token = extractToken(req);

  if (!token) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Please authenticate');
  }

  let payload: JWTPayload;

  try {
    payload = await verifyToken(token);
  } catch {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Please authenticate');
  }

  if (payload.type !== tokenTypes.ACCESS) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Please authenticate');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Please authenticate');
  }

  (req as AuthenticatedRequest).user = user;

  if (requiredRights.length) {
    const userRights: readonly string[] | undefined = roleRights.get(user.role);
    const hasRequiredRights = requiredRights.every((right) => userRights?.includes(right));

    if (!hasRequiredRights && req.params.userId !== user.id) {
      throw new ApiError(httpStatus.FORBIDDEN, 'Forbidden');
    }
  }
};

const auth =
  (...requiredRights: string[]) =>
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      await authenticateRequest(req, requiredRights);
      next();
    } catch (error) {
      next(error);
    }
  };

export default auth;
