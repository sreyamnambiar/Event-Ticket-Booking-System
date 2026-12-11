import { NextFunction, Request, RequestHandler, Response } from 'express';
import { Role } from '../domain/types';
import { ForbiddenError, UnauthorizedError } from '../errors';
import { AuthService } from '../services/authService';

export interface AuthContext {
  userId: number;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header and exposes it as `req.auth`. */
export function authenticate(authService: AuthService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.header('Authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return next(new UnauthorizedError());
    }
    try {
      const payload = authService.verifyToken(token);
      req.auth = { userId: payload.sub, role: payload.role };
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** Use after `authenticate` on routes that only admins may call. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.auth?.role !== 'admin') {
    return next(new ForbiddenError('Admin access required'));
  }
  next();
};
