import 'dotenv/config';

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.API_PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-in-production-32chars',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-in-production-32chars',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  csrfSecret: process.env.CSRF_SECRET ?? 'dev-csrf-secret-change-in-production-32chars',
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  analyticsServiceUrl: process.env.ANALYTICS_SERVICE_URL ?? 'http://localhost:8000',
  analyticsInternalApiKey: process.env.ANALYTICS_INTERNAL_API_KEY ?? 'dev-internal-analytics-key',
  analyticsTimeoutMs: Number(process.env.ANALYTICS_TIMEOUT_MS ?? 4000),
  storageProvider: process.env.STORAGE_PROVIDER ?? 'sandbox',
  storageLocalDir: process.env.STORAGE_LOCAL_DIR ?? './uploads',
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET ?? 'sandbox-payment-webhook-secret',
  esignWebhookSecret: process.env.ESIGN_WEBHOOK_SECRET ?? 'sandbox-esign-webhook-secret',
};
