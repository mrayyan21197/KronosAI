import type { ErrorRequestHandler } from 'express';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  console.error(err);

  const isProduction = env.NODE_ENV === 'production';

  res.status(500).json({
    success: false,
    message: isProduction
      ? 'Internal server error'
      : err instanceof Error
        ? err.message
        : 'Internal server error',
    ...(!isProduction &&
      err instanceof Error &&
      err.stack !== undefined && { stack: err.stack }),
  });
};
