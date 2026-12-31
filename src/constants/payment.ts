export const PAYMENT_CURRENCY = 'BDT';
export const PAYMENT_GATEWAY = 'sslcommerz';

export const SSLCOMMERZ_API_URL =
    process.env.SSLCOMMERZ_IS_LIVE === 'true'
        ? 'https://securepay.sslcommerz.com'
        : 'https://sandbox.sslcommerz.com';
