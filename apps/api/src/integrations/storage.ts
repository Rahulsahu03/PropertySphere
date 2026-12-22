import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

export interface SignedUrlResult {
  url: string;
  expiresAt: string;
  provider: 'sandbox' | 's3';
}

export function verifyStorageFileConstraints(mimeType: string, sizeBytes: number): { valid: boolean; reason?: string } {
  const allowedMimes = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
  if (!allowedMimes.has(mimeType)) {
    return { valid: false, reason: 'Unsupported file type. Allowed: PDF, PNG, JPEG, WEBP.' };
  }
  if (sizeBytes <= 0 || sizeBytes > 10 * 1024 * 1024) {
    return { valid: false, reason: 'File size must be between 1 byte and 10 MB.' };
  }
  return { valid: true };
}

export function generateStorageKey(documentType: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${env.storageProvider}/${documentType.toLowerCase()}/${crypto.randomUUID()}-${safeName}`;
}

export async function saveSandboxObject(storageKey: string, content: Buffer): Promise<void> {
  const targetPath = path.resolve(env.storageLocalDir, storageKey);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, content);
}

export function createShortLivedSignedUrl(documentId: string, storageKey: string, ttlSeconds = 300): SignedUrlResult {
  const expiresEpoch = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${documentId}:${storageKey}:${expiresEpoch}`;
  const sig = crypto.createHmac('sha256', env.jwtAccessSecret).update(payload).digest('hex');

  return {
    url: `/api/v1/documents/${documentId}/download?expires=${expiresEpoch}&sig=${sig}`,
    expiresAt: new Date(expiresEpoch * 1000).toISOString(),
    provider: env.storageProvider === 's3' ? 's3' : 'sandbox',
  };
}

export function verifySignedUrlSignature(documentId: string, storageKey: string, expires: number, sig: string): boolean {
  if (Math.floor(Date.now() / 1000) > expires) return false;
  const payload = `${documentId}:${storageKey}:${expires}`;
  const expected = crypto.createHmac('sha256', env.jwtAccessSecret).update(payload).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}
