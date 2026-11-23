import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/errors';

/** Central error handler — maps ApiError → structured JSON, everything else → 500. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ApiError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details !== undefined ? { details: err.details } : {}) },
    });
    return;
  }
  console.error('[devpulse:error]', err);
  res.status(500).json({
    error: { code: 'INTERNAL', message: 'Something went wrong on our side.' },
  });
}
