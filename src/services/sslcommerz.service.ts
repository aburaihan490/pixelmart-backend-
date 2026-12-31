import Env from '../config/env.config.js';
import { SSLCOMMERZ_API_URL } from '../constants/payment.js';
import { ApiError } from '../utils/ApiError.js';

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

interface SslCommerzResponse {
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
    error?: string;
    [key: string]: unknown;
}

const postToGateway = async (
    path: string,
    body: URLSearchParams,
): Promise<SslCommerzResponse> => {
    const storeId = Env.sslcommerz_store_id;
    const storePassword = Env.sslcommerz_store_password;

    if (!storeId || !storePassword) {
        throw new ApiError(
            503,
            'SSLCommerz credentials are not configured on the server',
        );
    }

    body.append('store_id', storeId);
    body.append('store_passwd', storePassword);
    body.append('format', 'json');

    const response = await fetch(`${SSLCOMMERZ_API_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
    });

    if (!response.ok) {
        throw new ApiError(502, 'Payment gateway request failed');
    }

    const data = (await response.json()) as SslCommerzResponse;

    if (data.status !== 'SUCCESS') {
        throw new ApiError(
            400,
            data.error || 'Payment gateway rejected the request',
        );
    }

    return data;
};

const initiatePayment = async (
    input: InitiatePaymentInput,
): Promise<SslCommerzResponse> => {
    const body = new URLSearchParams({
        tran_id: input.tranId,
        total_amount: input.amount.toFixed(2),
        currency: 'BDT',
        success_url: input.successUrl,
        fail_url: input.failUrl,
        cancel_url: input.cancelUrl,
        ipn_url: input.ipnUrl,
        shipping_method: 'NO',
        product_name: input.productName,
        product_category: 'Digital',
        product_profile: 'general',
        cus_name: input.customerName,
        cus_email: input.customerEmail,
        cus_add1: 'N/A',
        cus_city: 'N/A',
        cus_country: 'Bangladesh',
        cus_phone: input.customerPhone || 'N/A',
    });

    return postToGateway('/v3/init/', body);
};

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

    return postToGateway('/validator/order/validate/', body);
};

export const sslCommerzService = {
    initiatePayment,
    validatePayment,
};
