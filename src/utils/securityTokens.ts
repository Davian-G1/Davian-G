import crypto from 'crypto';
import path from 'path';

export interface DownloadTokenPayload {
  orderId: string;
  productId: string;
  exp: number;
}

export function createDownloadToken(
  orderId: string,
  productId: string,
  secret: string,
  ttlSeconds = 900
): { token: string; exp: number } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const message = `${orderId}:${productId}:${exp}`;
  const token = crypto.createHmac('sha256', secret).update(message).digest('hex');
  return { token, exp };
}

export function verifyDownloadToken(
  orderId: string,
  productId: string,
  token: string,
  exp: number,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): { valid: boolean; reason?: string } {
  if (!orderId || !productId || !token || !Number.isFinite(exp)) {
    return { valid: false, reason: 'Missing token parameters.' };
  }
  if (exp < nowSeconds) {
    return { valid: false, reason: 'Download link has expired.' };
  }
  const message = `${orderId}:${productId}:${exp}`;
  const expectedHex = crypto.createHmac('sha256', secret).update(message).digest('hex');
  const providedBuf = Buffer.from(token, 'utf8');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return { valid: false, reason: 'Invalid token signature.' };
  }
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { valid: false, reason: 'Invalid token signature.' };
  }
  return { valid: true };
}

export function resolveSafeChildPath(baseDir: string, unsafeFilename: string): string | null {
  if (!unsafeFilename || typeof unsafeFilename !== 'string') return null;
  if (unsafeFilename.includes('\0') || unsafeFilename.includes('..') || unsafeFilename.includes('/') || unsafeFilename.includes('\\')) {
    return null;
  }
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, unsafeFilename);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    return null;
  }
  return resolved;
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string | undefined,
  webhookSecret: string,
  toleranceSeconds = 300
): boolean {
  if (!sigHeader || !webhookSecret) return false;
  const parts = Object.fromEntries(
    sigHeader.split(',').map((entry) => {
      const idx = entry.indexOf('=');
      return idx > 0 ? [entry.slice(0, idx).trim(), entry.slice(idx + 1).trim()] : ['', ''];
    })
  );
  const timestamp = Number(parts.t);
  const signature = parts.v1;
  if (!Number.isFinite(timestamp) || !signature) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - timestamp) > toleranceSeconds) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto.createHmac('sha256', webhookSecret).update(signedPayload).digest('hex');
  const providedBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}
