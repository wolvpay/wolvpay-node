import { WolvPayClient, ApiError, WolvPayError } from '../src/index.js';

const client = new WolvPayClient(process.env.WOLVPAY_API_KEY ?? 'your_api_key_here');

// ─────────────────────────────────────────────
// Example 1: Hosted invoice
// ─────────────────────────────────────────────
async function hostedInvoiceExample() {
  try {
    const invoice = await client.createInvoice({
      amount: 50,
      currency: 'USD',
      description: 'Order #1001',
      white_label: false,
      redirect_url: 'https://example.com/thank-you',
    });

    console.log('Hosted invoice created!');
    console.log('Invoice ID :', invoice.invoice_id);
    console.log('Pay URL    :', invoice.url);
    console.log('Status     :', invoice.status);
  } catch (err) {
    if (err instanceof ApiError) {
      console.error(`API error [${err.statusCode}]:`, err.message);
    } else if (err instanceof WolvPayError) {
      console.error('SDK error:', err.message);
    }
  }
}

// ─────────────────────────────────────────────
// Example 2: Retrieve an invoice
// ─────────────────────────────────────────────
async function getInvoiceExample() {
  try {
    const invoice = await client.getInvoice('INVabc123def456');

    console.log('Status:', invoice.status);

    if (invoice.status === 'AWAITING_PAYMENT') {
      console.log(`Send ${invoice.coin_amount} ${invoice.coin?.toUpperCase()}`);
      console.log('To:', invoice.coin_address);
    }
  } catch (err) {
    if (err instanceof ApiError) {
      console.error(`API error [${err.statusCode}]:`, err.message);
    }
  }
}

// ─────────────────────────────────────────────
// Example 3: List invoices
// ─────────────────────────────────────────────
async function listInvoicesExample() {
  try {
    const result = await client.listInvoices(1, 3);

    console.log(`Total invoices: ${result.pagination.total_items}`);
    for (const inv of result.invoices) {
      console.log(`  ${inv.invoice_id} | ${inv.status} | $${inv.amount}`);
    }
  } catch (err) {
    if (err instanceof ApiError) {
      console.error(`API error [${err.statusCode}]:`, err.message);
    }
  }
}

// ─────────────────────────────────────────────
// Example 4: Supported coins
// ─────────────────────────────────────────────
async function getCoinsExample() {
  try {
    const coins = await client.getCoins();

    console.log('Supported coins:');
    for (const coin of coins) {
      console.log(`  ${coin.coin.padEnd(18)} ${coin.name} — $${coin.prices['USD']}`);
    }
  } catch (err) {
    if (err instanceof WolvPayError) {
      console.error('SDK error:', err.message);
    }
  }
}

(async () => {
  await hostedInvoiceExample();
  await getInvoiceExample();
  await listInvoicesExample();
  await getCoinsExample();
})();
