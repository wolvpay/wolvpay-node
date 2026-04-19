// ─────────────────────────────────────────────────────────────────────────────
// WolvPay Node.js SDK — Custom Errors
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Base error class for all WolvPay SDK errors.
 */
export class WolvPayError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WolvPayError';
    // Maintain proper prototype chain in transpiled ES5.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when the WolvPay API returns a 4xx or 5xx HTTP response.
 */
export class ApiError extends WolvPayError {
  readonly statusCode: number;
  readonly errorData: unknown;

  constructor(message: string, statusCode: number, errorData?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errorData = errorData;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when webhook signature verification fails or the payload is malformed.
 */
export class WebhookError extends WolvPayError {
  constructor(message: string) {
    super(message);
    this.name = 'WebhookError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
