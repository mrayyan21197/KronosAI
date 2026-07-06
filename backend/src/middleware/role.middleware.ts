import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../models/User.model';
import { ApiError } from '../utils/ApiError';

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const role = req.user?.role as UserRole | undefined;

    if (role === undefined || !roles.includes(role)) {
      next(new ApiError(403, 'Forbidden: Insufficient privileges'));
      return;
    }

    next();
  };
}
