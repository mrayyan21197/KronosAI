/**
 * TENANT ISOLATION RULE
 * ---------------------
 * Every Mongoose query touching tenant-scoped collections (User, Job, Candidate,
 * Assessment) MUST include organizationId in its filter. This middleware provides
 * req.organizationId — controllers are responsible for using it in every query.
 */

import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';

export function requireTenant(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const organizationId = req.user?.organizationId;

  if (typeof organizationId !== 'string' || organizationId.length === 0) {
    next(new ApiError(401, 'Unauthorized'));
    return;
  }

  req.organizationId = organizationId;
  next();
}
