import { createHmac, timingSafeEqual } from 'node:crypto';
import { WebhookError } from './errors.js';
import type { WebhookPayload } from './types.js';

// ─────────────────────────────────────────────────────────────────────────────
// WolvPay Node.js SDK — Webhook Signature Verification
// ─────────────────────────────────────────────────────────────────────────────

/** Header name variants WolvPay may send. */
const SIGNATURE_HEADER_VARIANTS = [
  'x-wolvpay-signature',
  'X-WolvPay-Signature',
  'X-Wolvpay-Signature',
  'X-WOLVPAY-SIGNATURE',
] as const;

/**
 * Extract the WolvPay signature from a headers object.
 *
 * Handles all common casing variants since HTTP servers may normalise header names.
 *
 * @param headers - A headers object (e.g. `request.headers` or `Object.fromEntries(req.headers)`).
 */
export function extractWebhookSignature(
  headers: Record<string, string | string[] | undefined> | Headers
): string {
  // Handle native Web API Headers object (e.g. Next.js App Router)
  if (typeof (headers as Headers).get === 'function') {
    const h = headers as Headers;
    for (const variant of SIGNATURE_HEADER_VARIANTS) {
      const value = h.get(variant);
      if (value) return value;
    }
    return '';
  }

  // Handle plain objects (e.g. Node.js http.IncomingMessage.headers)
  const plain = headers as Record<string, string | string[] | undefined>;
  for (const variant of SIGNATURE_HEADER_VARIANTS) {
    const value = plain[variant] ?? plain[variant.toLowerCase()];
    if (value) return Array.isArray(value) ? value[0] : value;
  }

  return '';
}

/**
 * Verify a WolvPay webhook signature and decode the payload.
 *
 * **Important:** Pass the raw request body string, not a parsed object.
 * Parsing the body before verification will break the signature check.
 *
 * @param rawBody  - Raw request body as a string.
 * @param signature - Value of the X-WolvPay-Signature header.
 * @param secret   - Your WolvPay webhook secret from the dashboard.
 *
 * @returns The verified, decoded webhook payload.
 *
 * @throws {WebhookError} If the signature is missing, invalid, or the payload cannot be parsed.
 *
 * @example
 * ```ts
 * // Next.js App Router
 * const rawBody = await request.text();
 * const signature = extractWebhookSignature(request.headers);
 * const event = verifyWebhook(rawBody, signature, process.env.WOLVPAY_WEBHOOK_SECRET!);
 * ```
 */
export function verifyWebhook(
  rawBody: string,
  signature: string,
  secret: string
): WebhookPayload {
  if (!signature) {
    throw new WebhookError('Missing X-WolvPay-Signature header.');
  }

  if (!secret) {
    throw new WebhookError('Webhook secret is required.');
  }

  const computed = createHmac('sha256', secret).update(rawBody).digest('hex');

  // Use timing-safe comparison to prevent timing attacks.
  let isValid: boolean;
  try {
    isValid =
      signature.length === computed.length &&
      timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(computed, 'utf8'));
  } catch {
    isValid = false;
  }

  if (!isValid) {
    throw new WebhookError('Webhook signature verification failed.');
  }

  if (!rawBody) {
    throw new WebhookError('Webhook payload is empty.');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    throw new WebhookError('Invalid webhook payload: failed to parse JSON.');
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new WebhookError('Invalid webhook payload: expected a JSON object.');
  }

  return payload as WebhookPayload;
}
