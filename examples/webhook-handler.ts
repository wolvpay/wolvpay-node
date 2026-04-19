/**
 * Webhook handler example for Node.js (Express).
 *
 * For Next.js App Router, see the inline comment below.
 */
import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { verifyWebhook, extractWebhookSignature, WebhookError } from '../src/index.js';

// ─────────────────────────────────────────────────────────────────────────────
// Express / plain Node.js
// ─────────────────────────────────────────────────────────────────────────────

function readRawBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk: Buffer) => (data += chunk.toString()));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  if (req.method !== 'POST' || req.url !== '/webhooks/wolvpay') {
    res.writeHead(404).end();
    return;
  }

  const rawBody = await readRawBody(req);

  const headers: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    headers[key] = value;
  }

  const signature = extractWebhookSignature(headers);
  const secret = process.env.WOLVPAY_WEBHOOK_SECRET ?? '';

  let event;
  try {
    event = verifyWebhook(rawBody, signature, secret);
  } catch (err) {
    if (err instanceof WebhookError) {
      console.error('[WolvPay] Verification failed:', err.message);
      res.writeHead(401).end('Unauthorized');
      return;
    }
    res.writeHead(500).end();
    return;
  }

  // ─────────────────────────────────────────────
  // Handle the verified event.
  // ─────────────────────────────────────────────
  console.log(`[WolvPay] Event: ${event.status} — ${event.invoice_id}`);

  switch (event.status) {
    case 'PAID':
      await fulfillOrder(event.invoice_id);
      break;
    case 'CONFIRMING_PAYMENT':
      console.log('[WolvPay] Payment detected, awaiting confirmations.');
      break;
    case 'UNDERPAID':
      console.warn('[WolvPay] Invoice underpaid:', event.invoice_id);
      break;
    case 'EXPIRED':
      await markExpired(event.invoice_id);
      break;
    default:
      console.warn('[WolvPay] Unhandled status:', event.status);
  }

  res.writeHead(200).end('OK');
});

server.listen(3000, () => console.log('Webhook listener running on port 3000'));

// ─────────────────────────────────────────────
// Stub handlers — replace with your own logic.
// ─────────────────────────────────────────────
async function fulfillOrder(invoiceId: string): Promise<void> {
  console.log('[WolvPay] Fulfilling order for invoice:', invoiceId);
  // Update database, send confirmation email, etc.
}

async function markExpired(invoiceId: string): Promise<void> {
  console.log('[WolvPay] Marking expired:', invoiceId);
}

// ─────────────────────────────────────────────────────────────────────────────
// Next.js App Router example (app/api/webhooks/wolvpay/route.ts)
// ─────────────────────────────────────────────────────────────────────────────
/*
import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhook, extractWebhookSignature, WebhookError } from '@wolvpay/sdk';

export async function POST(request: NextRequest) {
  const rawBody = await request.text(); // MUST use .text() not .json()
  const signature = extractWebhookSignature(request.headers);

  let event;
  try {
    event = verifyWebhook(rawBody, signature, process.env.WOLVPAY_WEBHOOK_SECRET!);
  } catch (err) {
    if (err instanceof WebhookError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }

  if (event.status === 'PAID') {
    await fulfillOrder(event.invoice_id);
  }

  return NextResponse.json({ received: true });
}
*/
