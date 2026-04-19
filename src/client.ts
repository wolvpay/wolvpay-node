import { ApiError, WolvPayError } from './errors.js';
import type {
  Coin,
  CreateInvoiceParams,
  Invoice,
  InvoiceList,
  WolvPayApiResponse,
  WolvPayErrorResponse,
} from './types.js';

// ─────────────────────────────────────────────────────────────────────────────
// WolvPay Node.js SDK — API Client
// ─────────────────────────────────────────────────────────────────────────────

const BASE_URL = 'https://wolvpay.com/api/v1';

/**
 * WolvPay API client.
 *
 * @example
 * ```ts
 * import { WolvPayClient } from '@wolvpay/sdk';
 *
 * const client = new WolvPayClient(process.env.WOLVPAY_API_KEY!);
 * const invoice = await client.createInvoice({ amount: 50, currency: 'USD' });
 * ```
 */
export class WolvPayClient {
  private readonly apiKey: string;

  constructor(apiKey: string) {
    if (!apiKey || apiKey.trim() === '') {
      throw new Error('WolvPay API key is required.');
    }
    this.apiKey = apiKey;
  }

  // ===========================================================================
  // Coins
  // ===========================================================================

  /**
   * Retrieve all supported cryptocurrencies and their current exchange rates.
   */
  async getCoins(): Promise<Coin[]> {
    const response = await this.request<Coin[]>('GET', '/coins');
    return response.data;
  }

  // ===========================================================================
  // Invoices
  // ===========================================================================

  /**
   * Create a new payment invoice.
   *
   * - Set `white_label: false` for a hosted invoice (returns a payment URL).
   * - Omit `coin` to let the customer select the cryptocurrency
   *   (status will be `AWAITING_SELECTION`).
   *
   * @example
   * ```ts
   * // Hosted invoice
   * const invoice = await client.createInvoice({
   *   amount: 50,
   *   currency: 'USD',
   *   white_label: false,
   *   redirect_url: 'https://example.com/thank-you',
   * });
   * // Redirect user to invoice.url
   *
   * // White-label invoice with a pre-selected coin
   * const invoice = await client.createInvoice({
   *   amount: 100,
   *   currency: 'EUR',
   *   coin: 'ltc',
   * });
   * // Display invoice.coin_address and invoice.coin_amount to user
   * ```
   */
  async createInvoice(params: CreateInvoiceParams): Promise<Invoice> {
    const response = await this.request<Invoice>('POST', '/invoices', {
      ...params,
      currency: params.currency?.toUpperCase() ?? 'USD',
    });
    return response.data;
  }

  /**
   * Retrieve a specific invoice by ID.
   *
   * @param invoiceId - The invoice ID (e.g. "INVabc123def456").
   */
  async getInvoice(invoiceId: string): Promise<Invoice> {
    const response = await this.request<Invoice>('GET', `/invoices/${encodeURIComponent(invoiceId)}`);
    return response.data;
  }

  /**
   * Update a white-label invoice by selecting a cryptocurrency.
   *
   * Only available for white-label invoices created without a `coin` specified.
   * The invoice must have status `AWAITING_SELECTION`.
   *
   * @param invoiceId - The invoice ID.
   * @param coin      - Cryptocurrency code (e.g. "btc", "ltc", "erc20_usdt").
   */
  async updateInvoice(invoiceId: string, coin: string): Promise<Invoice> {
    const response = await this.request<Invoice>(
      'POST',
      `/invoices/${encodeURIComponent(invoiceId)}`,
      { coin: coin.toLowerCase() }
    );
    return response.data;
  }

  /**
   * List all invoices with optional pagination.
   *
   * @param page  - Page number (default: 1).
   * @param limit - Invoices per page (default: 3, max: 3).
   */
  async listInvoices(page = 1, limit = 3): Promise<InvoiceList> {
    const response = await this.request<InvoiceList>('GET', '/invoices', undefined, {
      page: String(page),
      limit: String(limit),
    });
    return response.data;
  }

  // ===========================================================================
  // Internal HTTP transport
  // ===========================================================================

  private async request<T>(
    method: string,
    path: string,
    body?: Record<string, unknown>,
    query?: Record<string, string>
  ): Promise<WolvPayApiResponse<T>> {
    let url = `${BASE_URL}${path}`;

    if (query && Object.keys(query).length > 0) {
      url += '?' + new URLSearchParams(query).toString();
    }

    const init: RequestInit = {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    };

    if (body !== undefined && method === 'POST') {
      init.body = JSON.stringify(body);
    }

    let res: Response;
    try {
      res = await fetch(url, init);
    } catch (err) {
      throw new WolvPayError(
        `Network request failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new WolvPayError('Failed to parse WolvPay API response as JSON.');
    }

    if (!res.ok) {
      const errBody = json as Partial<WolvPayErrorResponse>;
      const message =
        errBody?.error?.message ??
        (json as Record<string, unknown>)?.['message'] ??
        'WolvPay API returned an error.';
      throw new ApiError(String(message), res.status, errBody?.error);
    }

    return json as WolvPayApiResponse<T>;
  }
}
