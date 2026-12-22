import { env } from '../config/env.js';
import { log } from '../lib/logger.js';

export interface GeospatialSearchParams {
  latitude: number;
  longitude: number;
  radiusKm: number;
  city?: string;
  propertyType?: string;
  maxRentCents?: number;
  page?: number;
  limit?: number;
}

async function fetchWithRetry(url: string, init: RequestInit, retries = 1): Promise<globalThis.Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(env.analyticsTimeoutMs),
      });
      if (res.ok || res.status < 500) {
        return res;
      }
      lastErr = new Error(`Upstream HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

export async function callAnalyticsService<T>(path: string, body: unknown): Promise<{ ok: boolean; data?: T; fallback?: boolean }> {
  try {
    const baseUrl = process.env.ANALYTICS_SERVICE_URL ?? env.analyticsServiceUrl;
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const targetUrl = new URL(path.replace(/^\//, ''), normalizedBase).toString();
    const res = await fetchWithRetry(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Api-Key': env.analyticsInternalApiKey,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      log('warn', 'Analytics service returned non-OK status', { path, status: res.status });
      return { ok: false, fallback: true };
    }

    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch (err) {
    log('warn', 'Analytics service unreachable, using graceful fallback', {
      path,
      error: err instanceof Error ? err.message : String(err),
    });
    return { ok: false, fallback: true };
  }
}
