import crypto from 'node:crypto';
import { env } from '../config/env.js';

export interface SandboxPaymentResult {
  provider: 'SANDBOX_PAYMENT';
  providerReference: string;
  status: 'SUCCEEDED' | 'FAILED';
  isSandbox: true;
  notice: string;
}

/**
 * Educational Payment Sandbox Adapter.
 * Never processes real financial transactions.
 */
export async function processSandboxPayment(params: {
  amountCents: number;
  paymentMethod: string;
  idempotencyKey: string;
}): Promise<SandboxPaymentResult> {
  // Deterministic failure simulation for testing failure paths
  if (params.idempotencyKey.startsWith('fail-')) {
    return {
      provider: 'SANDBOX_PAYMENT',
      providerReference: `sbx_fail_${crypto.randomBytes(6).toString('hex')}`,
      status: 'FAILED',
      isSandbox: true,
      notice: 'Simulated sandbox payment failure for testing.',
    };
  }

  return {
    provider: 'SANDBOX_PAYMENT',
    providerReference: `sbx_ch_${crypto.randomBytes(8).toString('hex')}`,
    status: 'SUCCEEDED',
    isSandbox: true,
    notice: 'Sandbox payment recorded. No real money was charged.',
  };
}

export function verifyPaymentWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', env.paymentWebhookSecret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}
