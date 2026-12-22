import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { log } from '../lib/logger.js';

export const metrics = {
  totalRequests: 0,
  errorRequests: 0,
  statusCounts: {} as Record<number, number>,
};

export function requestContext(req: Request, res: Response, next: NextFunction) {
  const incomingId = req.header('x-request-id');
  const requestId = incomingId && incomingId.length <= 128 ? incomingId : crypto.randomUUID();
  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const start = Date.now();
  metrics.totalRequests += 1;

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    metrics.statusCounts[res.statusCode] = (metrics.statusCounts[res.statusCode] ?? 0) + 1;
    if (res.statusCode >= 500) {
      metrics.errorRequests += 1;
    }
    log('info', 'HTTP request completed', {
      requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
    });
  });

  next();
}
