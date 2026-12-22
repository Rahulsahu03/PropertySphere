import { Router } from 'express';
import { prisma } from '@propertysphere/database';
import { verifyEsignWebhookSignature } from '../../integrations/esign.js';
import { verifyPaymentWebhookSignature } from '../../integrations/payment.js';
import { AppError, sendSuccess } from '../../lib/errors.js';

export const webhooksRouter = Router();

webhooksRouter.post('/payment', async (req, res, next) => {
  try {
    const rawBody = JSON.stringify(req.body);
    const sig = req.header('x-sandbox-signature');
    if (!verifyPaymentWebhookSignature(rawBody, sig)) {
      throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Payment webhook signature verification failed.');
    }

    const externalEventId = String(req.body.eventId ?? '');
    if (!externalEventId) {
      throw new AppError(400, 'MISSING_EVENT_ID', 'Webhook eventId is required.');
    }

    const existing = await prisma.webhookEvent.findUnique({
      where: { provider_externalEventId: { provider: 'SANDBOX_PAYMENT', externalEventId } },
    });
    if (existing) {
      return sendSuccess(res, { event: existing, idempotentReplay: true });
    }

    const created = await prisma.webhookEvent.create({
      data: {
        provider: 'SANDBOX_PAYMENT',
        externalEventId,
        eventType: String(req.body.eventType ?? 'payment.updated'),
        payload: req.body,
        status: 'PROCESSED',
        processedAt: new Date(),
      },
    });
    return sendSuccess(res, { event: created }, 201);
  } catch (err) {
    return next(err);
  }
});

webhooksRouter.post('/esign', async (req, res, next) => {
  try {
    const rawBody = JSON.stringify(req.body);
    const sig = req.header('x-sandbox-signature');
    if (!verifyEsignWebhookSignature(rawBody, sig)) {
      throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'E-sign webhook signature verification failed.');
    }

    const externalEventId = String(req.body.eventId ?? '');
    if (!externalEventId) {
      throw new AppError(400, 'MISSING_EVENT_ID', 'Webhook eventId is required.');
    }

    const existing = await prisma.webhookEvent.findUnique({
      where: { provider_externalEventId: { provider: 'SANDBOX_ESIGN', externalEventId } },
    });
    if (existing) {
      return sendSuccess(res, { event: existing, idempotentReplay: true });
    }

    const created = await prisma.webhookEvent.create({
      data: {
        provider: 'SANDBOX_ESIGN',
        externalEventId,
        eventType: String(req.body.eventType ?? 'envelope.completed'),
        payload: req.body,
        status: 'PROCESSED',
        processedAt: new Date(),
      },
    });
    return sendSuccess(res, { event: created }, 201);
  } catch (err) {
    return next(err);
  }
});
