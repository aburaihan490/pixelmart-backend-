import Env from "../config/env.config.js";
import {
  SSLCOMMERZ_INIT_URL,
  SSLCOMMERZ_VALIDATION_URL,
} from "../constants/payment.js";
import { ApiError } from "../utils/ApiError.js";

interface InitiatePaymentInput {
  tranId: string;
  amount: number;
  productName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}

export interface SslCommerzResponse {
  status: string;
  sessionkey?: string;
  GatewayPageURL?: string;
  val_id?: string;
  tran_id?: string;
  amount?: string;
  store_amount?: string;
  card_type?: string;
  bank_tran_id?: string;
  status_code?: string;
  failedreason?: string;
  error?: string;
  [key: string]: unknown;
}

// শুধু HTTP ও JSON error throw করে।
// Business status (SUCCESS / VALID / FAILED ...) caller নিজে দেখবে।
const postToGateway = async (
  url: string,
  body: URLSearchParams,
): Promise<SslCommerzResponse> => {
  const storeId = Env.sslcommerz_store_id;
  const storePassword = Env.sslcommerz_store_password;

  if (
    typeof storeId !== "string" ||
    typeof storePassword !== "string" ||
    !storeId ||
    !storePassword
  ) {
    throw new ApiError(
      503,
      "SSLCommerz credentials are not configured on the server",
    );
  }

  body.append("store_id", storeId);
  body.append("store_passwd", storePassword);
  body.append("format", "json");

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const text = await response.text();

  if (!response.ok) {
    console.error("SSLCommerz HTTP error:", response.status, text);
    throw new ApiError(502, "Payment gateway request failed");
  }

  try {
    return JSON.parse(text) as SslCommerzResponse;
  } catch {
    console.error("SSLCommerz non-JSON response:", text);
    throw new ApiError(502, "Payment gateway returned an invalid response");
  }
};

const initiatePayment = async (
  input: InitiatePaymentInput,
): Promise<SslCommerzResponse> => {
  const body = new URLSearchParams({
    tran_id: input.tranId,
    total_amount: input.amount.toFixed(2),
    currency: "BDT",
    success_url: input.successUrl,
    fail_url: input.failUrl,
    cancel_url: input.cancelUrl,
    ipn_url: input.ipnUrl,
    shipping_method: "NO",
    product_name: input.productName,
    product_category: "Digital",
    product_profile: "general",
    cus_name: input.customerName,
    cus_email: input.customerEmail,
    cus_add1: "N/A",
    cus_city: "N/A",
    cus_country: "Bangladesh",
    cus_phone: input.customerPhone || "N/A",
  });

  const data = await postToGateway(SSLCOMMERZ_INIT_URL, body);

  if (data.status !== "SUCCESS") {
    console.error("SSLCommerz init rejected:", data);
    throw new ApiError(
      400,
      data.failedreason || data.error || "Payment gateway rejected the request",
    );
  }

  return data;
};

// Validation-এ status না মিললে throw করা হয় না।
// Caller দেখবে status === "VALID" বা "VALIDATED" কি না।
const validatePayment = async (
  valId: string,
  tranId: string,
  amount: number,
): Promise<SslCommerzResponse> => {
  const body = new URLSearchParams({
    val_id: valId,
    tran_id: tranId,
    amount: amount.toFixed(2),
  });

  return postToGateway(SSLCOMMERZ_VALIDATION_URL, body);
};

export const sslCommerzService = {
  initiatePayment,
  validatePayment,
};
