import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { hasPermission, type Permission, type UserRole } from '@propertysphere/shared';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.header('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieToken = req.cookies?.ps_access_token as string | undefined;
  return cookieToken ?? null;
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.'));
  }

  try {
    const payload = jwt.verify(token, env.jwtAccessSecret) as AuthUser & { sub?: string };
    req.user = {
      id: payload.id ?? payload.sub ?? '',
      email: payload.email,
      role: payload.role,
      fullName: payload.fullName,
    };
    return next();
  } catch {
    return next(new AppError(401, 'INVALID_TOKEN', 'Authentication token is invalid or expired.'));
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtAccessSecret) as AuthUser & { sub?: string };
    req.user = {
      id: payload.id ?? payload.sub ?? '',
      email: payload.email,
      role: payload.role,
      fullName: payload.fullName,
    };
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN_ROLE', 'You do not have permission for this role action.'));
    }
    return next();
  };
}

export function requirePermission(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
    }
    if (!hasPermission(req.user.role, permission)) {
      return next(new AppError(403, 'FORBIDDEN_PERMISSION', `Missing required permission: ${permission}`));
    }
    return next();
  };
}
