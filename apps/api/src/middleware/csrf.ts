import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors.js';

/**
 * CSRF protection for cookie-authenticated state-changing requests.
 * If a request uses Bearer token authentication, CSRF is not applicable.
 * If a request relies on cookies (ps_access_token or ps_refresh_token) without Bearer header,
 * we require the X-CSRF-Token header to match the ps_csrf_token cookie (double-submit pattern).
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) return next();

  const authHeader = req.header('authorization');
  if (authHeader?.startsWith('Bearer ')) return next();

  const hasAuthCookie = Boolean(req.cookies?.ps_access_token || req.cookies?.ps_refresh_token);
  if (!hasAuthCookie) return next();

  const csrfCookie = req.cookies?.ps_csrf_token as string | undefined;
  const csrfHeader = req.header('x-csrf-token');
  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return next(new AppError(403, 'CSRF_VALIDATION_FAILED', 'Invalid or missing CSRF token.'));
  }

  return next();
}
