import type { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../services/auth.service';
import { ApiError } from '../utils/ApiError';

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const token = req.cookies?.token;

  if (typeof token !== 'string' || token.length === 0) {
    next(new ApiError(401, 'Unauthorized'));
    return;
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch (error) {
    next(error);
  }
}
