// ─────────────────────────────────────────────────────────────────────────────
// WolvPay Node.js SDK — Type Definitions
// ─────────────────────────────────────────────────────────────────────────────

/** Exchange rates for a single coin, keyed by fiat currency code (e.g. "USD", "EUR"). */
export interface CoinPrices {
  [currency: string]: string;
}

/** A supported cryptocurrency returned by the Coins API. */
export interface Coin {
  /** Unique coin identifier used in API calls (e.g. `"btc"`, `"ltc"`, `"erc20_usdt"`). */
  coin: string;
  /** Full display name (e.g. `"Bitcoin"`). */
  name: string;
  /** URL path to the coin logo image. */
  logo: string;
  /** Minimum payable amount in this cryptocurrency (as a decimal string). */
  minimum_transaction_coin: string;
  /** Current exchange rates keyed by fiat currency code. */
  prices: CoinPrices;
}

/**
 * The possible lifecycle states of a WolvPay invoice.
 *
 * - `AWAITING_SELECTION`  — Invoice created; customer has not selected a coin yet.
 * - `AWAITING_PAYMENT`    — Coin selected; waiting for the customer to send funds.
 * - `CONFIRMING_PAYMENT`  — Payment detected on-chain; waiting for confirmations.
 * - `PAID`                — Payment confirmed and complete.
 * - `UNDERPAID`           — Payment received but amount is below what was required.
 * - `EXPIRED`             — Invoice timed out without payment.
 */
export type InvoiceStatus =
  | 'AWAITING_SELECTION'
  | 'AWAITING_PAYMENT'
  | 'CONFIRMING_PAYMENT'
  | 'PAID'
  | 'UNDERPAID'
  | 'EXPIRED';

/** A WolvPay payment invoice. */
export interface Invoice {
  /** Unique invoice identifier. */
  invoice_id: string;
  /** Hosted payment page URL. Present on hosted invoices only. */
  url?: string;
  /** Payment amount in the specified fiat currency. */
  amount: number;
  /** Invoice description provided at creation time. */
  description: string | null;
  /** Current invoice lifecycle status. */
  status: InvoiceStatus;
  /** Cryptocurrency code selected for payment (e.g. `"btc"`). `null` when AWAITING_SELECTION. */
  coin: string | null;
  /** Amount the customer must send in the selected cryptocurrency. */
  coin_amount: number | null;
  /** Amount already received. Useful for detecting underpayments. */
  coin_received?: number;
  /** Blockchain address the customer should send funds to. */
  coin_address: string | null;
  /** Post-payment redirect URL, if one was set at creation. */
  redirect_url: string | null;
  /** ISO 8601 timestamp when the invoice was created. */
  created_at: string;
  /** ISO 8601 timestamp when the invoice expires. */
  expires_at?: string;
  /** ISO 8601 timestamp of the last update (white-label coin selection). */
  updated_at?: string;
  /** List of accepted coin codes. Present when status is `AWAITING_SELECTION`. */
  available_coins?: string[];
}

/** Parameters accepted by {@link WolvPayClient.createInvoice}. */
export interface CreateInvoiceParams {
  /** Payment amount in the specified fiat currency. */
  amount: number;
  /** Fiat currency code (e.g. `"USD"`, `"EUR"`). Defaults to `"USD"`. */
  currency?: string;
  /** Cryptocurrency code (e.g. `"btc"`, `"ltc"`). Omit to use the AWAITING_SELECTION flow. */
  coin?: string;
  /** Optional description shown on the invoice. */
  description?: string;
  /** `true` = white-label (you control the UI), `false` = hosted page. Defaults to `true`. */
  white_label?: boolean;
  /** URL to redirect the customer to after successful payment. */
  redirect_url?: string;
}

/** Pagination metadata returned with list responses. */
export interface Pagination {
  current_page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
  next_page: number | null;
  previous_page: number | null;
}

/** Response shape for {@link WolvPayClient.listInvoices}. */
export interface InvoiceList {
  invoices: Invoice[];
  pagination: Pagination;
}

/** Standard JSON envelope wrapping every successful WolvPay API response. */
export interface WolvPayApiResponse<T> {
  success: boolean;
  result: string;
  code: number;
  data: T;
}

/** The JSON body POSTed by WolvPay to your webhook endpoint on payment events. */
export interface WebhookPayload {
  /** Invoice ID that triggered the event. */
  invoice_id: string;
  /** Fiat amount of the invoice. */
  amount: number;
  /** Invoice description. */
  description: string | null;
  /** New invoice status. */
  status: InvoiceStatus;
  /** Cryptocurrency used for payment (e.g. `"BTC"`). */
  coin: string;
  /** Expected crypto amount. */
  coin_amount: number;
  /** Actual crypto amount received. */
  coin_received: number;
  /** Blockchain address payment was sent to. */
  coin_address: string;
  /** Post-payment redirect URL. */
  redirect_url: string | null;
  /** Invoice creation timestamp. */
  created_at: string;
}

/** Error response shape returned by the WolvPay API on 4xx/5xx responses. */
export interface WolvPayErrorResponse {
  error: {
    /** Machine-readable error category (e.g. `"invalid_request_error"`). */
    type: string;
    /** Human-readable error message. */
    message: string;
    /** Short error code (e.g. `"missing_parameter"`). */
    code: string;
    /** The parameter that caused the error, if applicable. */
    param?: string;
  };
}
