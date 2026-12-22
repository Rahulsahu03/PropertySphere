import crypto from 'node:crypto';
import { env } from '../config/env.js';

export interface SandboxEnvelope {
  envelopeId: string;
  provider: 'SANDBOX_ESIGN';
  isLegallyBinding: false;
  signingUrl: string;
  notice: string;
}

/**
 * Educational E-Signature Sandbox Adapter.
 * Explicitly non-legally-binding; used only to model the contract workflow.
 */
export async function createSandboxEnvelope(leaseId: string, tenantEmail: string, ownerEmail: string): Promise<SandboxEnvelope> {
  const envelopeId = `sbx-env-${crypto.randomBytes(6).toString('hex')}`;
  return {
    envelopeId,
    provider: 'SANDBOX_ESIGN',
    isLegallyBinding: false,
    signingUrl: `/leases/${leaseId}?sandboxEnvelope=${envelopeId}&roles=${encodeURIComponent(`${tenantEmail},${ownerEmail}`)}`,
    notice: 'Educational e-signature sandbox. Not a legally binding signature.',
  };
}

export function verifyEsignWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', env.esignWebhookSecret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}
