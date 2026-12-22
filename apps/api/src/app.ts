import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { prisma } from '@propertysphere/database';
import { env } from './config/env.js';
import { openApiSpec } from './docs/openapi.js';
import { errorHandler, sendSuccess } from './lib/errors.js';
import { csrfProtection } from './middleware/csrf.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { metrics, requestContext } from './middleware/requestContext.js';
import { adminRouter } from './modules/admin/admin.router.js';
import { authRouter } from './modules/auth/auth.router.js';
import { documentsRouter } from './modules/documents/documents.router.js';
import { leasesRouter } from './modules/leases/leases.router.js';
import { lifecycleRouter } from './modules/lifecycle/lifecycle.router.js';
import { listingsRouter } from './modules/listings/listings.router.js';
import { maintenanceRouter } from './modules/maintenance/maintenance.router.js';
import { paymentsRouter } from './modules/payments/payments.router.js';
import { propertiesRouter } from './modules/properties/properties.router.js';
import { webhooksRouter } from './modules/webhooks/webhooks.router.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(','),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(requestContext);
  app.use(apiLimiter);
  app.use(csrfProtection);

  // Health & Readiness
  app.get('/health', (_req, res) => {
    return sendSuccess(res, { status: 'ok', service: 'propertysphere-api', uptimeSec: Math.round(process.uptime()) });
  });

  app.get('/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return sendSuccess(res, { status: 'ready', database: 'connected' });
    } catch {
      return res.status(503).json({
        success: false,
        error: { code: 'DEPENDENCY_UNAVAILABLE', message: 'Database is not ready.' },
        requestId: res.locals.requestId,
      });
    }
  });

  app.get('/metrics', (_req, res) => {
    return sendSuccess(res, metrics);
  });

  // OpenAPI & Swagger UI
  app.get('/api/openapi.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Versioned REST API v1
  const v1 = express.Router();
  v1.use('/auth', authRouter);
  v1.use('/webhooks', webhooksRouter);
  v1.use('/listings', listingsRouter);
  v1.use('/properties', propertiesRouter);
  v1.use('/leases', leasesRouter);
  v1.use('/maintenance', maintenanceRouter);
  v1.use('/documents', documentsRouter);
  v1.use('/', lifecycleRouter);
  v1.use('/', paymentsRouter);
  v1.use('/', adminRouter);

  app.use('/api/v1', v1);
  app.use(errorHandler);

  return app;
}

export default createApp();
