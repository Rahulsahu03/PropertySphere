import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '@propertysphere/database';
import { loginSchema, registerSchema } from '@propertysphere/shared';
import { env } from '../../config/env.js';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';

export const authRouter = Router();

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function signAccessToken(user: { id: string; email: string; role: string; fullName: string }) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, fullName: user.fullName },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn as jwt.SignOptions['expiresIn'] }
  );
}

function setAuthCookies(res: import('express').Response, accessToken: string, refreshToken: string) {
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie('ps_access_token', accessToken, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
  });
  res.cookie('ps_refresh_token', refreshToken, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.cookie('ps_csrf_token', csrfToken, {
    httpOnly: false,
    secure: env.cookieSecure,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return csrfToken;
}

authRouter.post('/register', authLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { email, password, fullName, phone, role } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, passwordHash, fullName, phone, role },
      select: { id: true, email: true, fullName: true, role: true, phone: true, createdAt: true },
    });

    const rawRefresh = crypto.randomBytes(48).toString('hex');
    const familyId = crypto.randomUUID();
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawRefresh),
        familyId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const accessToken = signAccessToken(user);
    const csrfToken = setAuthCookies(res, accessToken, rawRefresh);

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'USER_REGISTERED',
        entityType: 'User',
        entityId: user.id,
        correlationId: res.locals.requestId,
      },
    });

    return sendSuccess(res, { user, accessToken, refreshToken: rawRefresh, csrfToken }, 201);
  } catch (err) {
    return next(err);
  }
});

authRouter.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const rawRefresh = crypto.randomBytes(48).toString('hex');
    const familyId = crypto.randomUUID();
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawRefresh),
        familyId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const accessToken = signAccessToken(user);
    const csrfToken = setAuthCookies(res, accessToken, rawRefresh);

    return sendSuccess(res, {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        phone: user.phone,
      },
      accessToken,
      refreshToken: rawRefresh,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const rawRefresh = (req.body?.refreshToken as string | undefined) || (req.cookies?.ps_refresh_token as string | undefined);
    if (!rawRefresh) {
      throw new AppError(401, 'MISSING_REFRESH_TOKEN', 'Refresh token is required.');
    }

    const tokenHash = hashToken(rawRefresh);
    const existing = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!existing) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token not recognized.');
    }

    // Reuse detection: if already revoked, revoke entire family
    if (existing.revokedAt) {
      await prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId },
        data: { revokedAt: new Date() },
      });
      throw new AppError(401, 'REFRESH_TOKEN_REUSE_DETECTED', 'Session revoked due to token reuse.');
    }

    if (existing.expiresAt < new Date() || !existing.user.isActive) {
      throw new AppError(401, 'EXPIRED_REFRESH_TOKEN', 'Refresh token expired.');
    }

    const newRawRefresh = crypto.randomBytes(48).toString('hex');
    const newRecord = await prisma.$transaction(async (tx) => {
      const created = await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: hashToken(newRawRefresh),
          familyId: existing.familyId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });
      await tx.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date(), replacedBy: created.id },
      });
      return created;
    });

    const accessToken = signAccessToken(existing.user);
    const csrfToken = setAuthCookies(res, accessToken, newRawRefresh);

    return sendSuccess(res, {
      accessToken,
      refreshToken: newRawRefresh,
      tokenId: newRecord.id,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const rawRefresh = (req.body?.refreshToken as string | undefined) || (req.cookies?.ps_refresh_token as string | undefined);
    if (rawRefresh) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashToken(rawRefresh), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie('ps_access_token');
    res.clearCookie('ps_refresh_token');
    res.clearCookie('ps_csrf_token');
    return sendSuccess(res, { loggedOut: true });
  } catch (err) {
    return next(err);
  }
});

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, fullName: true, role: true, phone: true, isActive: true, createdAt: true },
    });
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    return sendSuccess(res, user);
  } catch (err) {
    return next(err);
  }
});
