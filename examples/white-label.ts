import { WolvPayClient, ApiError } from '../src/index.js';

const client = new WolvPayClient(process.env.WOLVPAY_API_KEY ?? 'your_api_key_here');

async function whiteLabelExample() {
  // ─────────────────────────────────────────────
  // Step 1: Create invoice without a coin.
  // Customer will choose the cryptocurrency.
  // ─────────────────────────────────────────────
  let invoice;

  try {
    invoice = await client.createInvoice({
      amount: 100,
      currency: 'EUR',
      description: 'Deposit for user #42',
      white_label: true,
    });

    console.log('Invoice created (awaiting coin selection)');
    console.log('Invoice ID     :', invoice.invoice_id);
    console.log('Status         :', invoice.status); // AWAITING_SELECTION
    console.log('Available coins:', invoice.available_coins?.join(', '));
  } catch (err) {
    if (err instanceof ApiError) {
      console.error(`API error [${err.statusCode}]:`, err.message);
    }
    return;
  }

  // ─────────────────────────────────────────────
  // Step 2: Customer picks "ltc".
  // Update the invoice with the selected coin.
  // ─────────────────────────────────────────────
  try {
    const updated = await client.updateInvoice(invoice.invoice_id, 'ltc');

    console.log('\nCoin selected!');
    console.log('Status      :', updated.status); // AWAITING_PAYMENT
    console.log(
      'Send        :',
      `${updated.coin_amount} ${updated.coin?.toUpperCase()}`
    );
    console.log('To address  :', updated.coin_address);
  } catch (err) {
    if (err instanceof ApiError) {
      console.error(`API error [${err.statusCode}]:`, err.message);
    }
  }
}

whiteLabelExample();
