export const PAYMENT_CURRENCY = "BDT";
export const PAYMENT_GATEWAY = "sslcommerz";

const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";
const SSLCOMMERZ_HOST = isLive
  ? "https://securepay.sslcommerz.com"
  : "https://sandbox.sslcommerz.com";

export const SSLCOMMERZ_INIT_URL = `${SSLCOMMERZ_HOST}/gwprocess/v4/api.php`;
export const SSLCOMMERZ_VALIDATION_URL = `${SSLCOMMERZ_HOST}/validator/api/validationserverAPI.php`;
