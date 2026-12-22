import type { NextFunction, Request, Response } from 'express';
import { log } from './logger.js';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function sendSuccess(res: Response, data: unknown, statusCode = 200, meta?: Record<string, unknown>) {
  return res.status(statusCode).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
    requestId: res.locals.requestId,
  });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const requestId = res.locals.requestId ?? 'unknown';

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
      requestId,
    });
  }

  // Handle Prisma unique/exclusion constraint errors safely without leaking SQL
  const prismaErr = err as { code?: string; message?: string };
  if (prismaErr?.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'CONFLICT_DUPLICATE',
        message: 'A conflicting record already exists.',
      },
      requestId,
    });
  }
  if (prismaErr?.message?.includes('leases_no_overlapping_active_unit')) {
    return res.status(409).json({
      success: false,
      error: {
        code: 'OVERLAPPING_ACTIVE_LEASE',
        message: 'This unit already has an active lease overlapping the requested dates.',
      },
      requestId,
    });
  }

  log('error', 'Unhandled API error', {
    requestId,
    path: req.path,
    method: req.method,
    errorName: err instanceof Error ? err.name : 'UnknownError',
    errorMessage: err instanceof Error ? err.message : String(err),
  });

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred. Please try again later.',
    },
    requestId,
  });
}
