import { QueryFilter } from 'mongoose';
import Payment, { IPayment } from './payment.model.js';
import Order from '../order/order.model.js';
import Product from '../product/product.model.js';
import User from '../user/user.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ORDER_STATUS, PAYMENT_STATUS } from '../../constants/status.js';
import { PAYMENT_CURRENCY } from '../../constants/payment.js';
import { generateTransactionId } from '../../utils/generateTransactionId.js';
import { sslCommerzService } from '../../services/sslcommerz.service.js';
import { emailService } from '../../services/email.service.js';
import { paginationQuerySchema } from '../../validators/common.validation.js';
import { z } from 'zod';
import Env from '../../config/env.config.js';

const buildUrls = (tranId: string) => {
    const base = Env.backend_url;
    return {
        successUrl: `${base}/api/payments/validate/${tranId}`,
        failUrl: `${base}/api/payments/validate/${tranId}`,
        cancelUrl: `${base}/api/payments/validate/${tranId}`,
        ipnUrl: `${base}/api/payments/ipn`,
    };
};

const initiatePayment = async (userId: string, orderId: string) => {
    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) {
        throw new ApiError(404, 'Order not found');
    }

    if (order.status !== ORDER_STATUS.PENDING) {
        throw new ApiError(409, 'Order is not payable');
    }

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const tranId = generateTransactionId();
    const urls = buildUrls(tranId);

    const gatewayResponse = await sslCommerzService.initiatePayment({
        tranId,
        amount: order.total,
        productName: order.items
            .map((item) => item.name)
            .join(', ')
            .slice(0, 200),
        customerName: user.name,
        customerEmail: user.email,
        customerPhone: user.phone || 'N/A',
        ...urls,
    });

    const payment = await Payment.create({
        user: userId,
        order: order._id,
        tranId,
        amount: order.total,
        currency: PAYMENT_CURRENCY,
        status: PAYMENT_STATUS.PENDING,
        gatewayResponse,
    });

    order.transactionId = tranId;
    order.payment = payment._id;
    await order.save();

    return {
        payment,
        gatewayUrl: gatewayResponse.GatewayPageURL,
        sessionKey: gatewayResponse.sessionkey,
    };
};

const finalizePayment = async (
    payment: IPayment,
    status:
        | PAYMENT_STATUS.SUCCESS
        | PAYMENT_STATUS.FAILED
        | PAYMENT_STATUS.CANCELLED,
    gatewayResponse?: Record<string, unknown>,
) => {
    payment.status = status;
    if (gatewayResponse) {
        payment.gatewayResponse = gatewayResponse;
    }
    await payment.save();

    const order = await Order.findById(payment.order);
    if (!order) {
        throw new ApiError(404, 'Order not found');
    }

    if (status === PAYMENT_STATUS.SUCCESS) {
        if (
            order.status !== ORDER_STATUS.PAID &&
            order.status !== ORDER_STATUS.COMPLETED
        ) {
            order.status = ORDER_STATUS.PAID;
            await order.save();

            await Product.updateMany(
                { _id: { $in: order.items.map((i) => i.product) } },
                { $inc: { totalSales: 1 } },
            );

            const buyer = await User.findById(order.user);
            if (buyer) {
                await emailService.sendEmail({
                    to: buyer.email,
                    subject: 'Payment confirmed',
                    text: `Payment for order ${order._id.toString()} was successful.`,
                });
            }
        }
    } else if (
        order.status === ORDER_STATUS.PENDING ||
        order.status === ORDER_STATUS.PAID
    ) {
        order.status =
            status === PAYMENT_STATUS.CANCELLED
                ? ORDER_STATUS.CANCELLED
                : ORDER_STATUS.FAILED;
        await order.save();
    }

    return { payment, order };
};

const handleIPN = async (body: {
    tran_id: string;
    val_id?: string;
    amount?: number;
    status?: string;
    payment_status?: string;
}) => {
    const payment = await Payment.findOne({ tranId: body.tran_id });
    if (!payment) {
        throw new ApiError(404, 'Payment transaction not found');
    }

    if (body.val_id) {
        const validation = await sslCommerzService.validatePayment(
            body.val_id,
            payment.tranId,
            payment.amount,
        );

        const isValid =
            (validation.status === 'VALID' ||
                validation.status === 'VALIDATED') &&
            (!body.amount || Number(validation.amount) >= payment.amount);

        if (isValid) {
            return finalizePayment(
                payment,
                PAYMENT_STATUS.SUCCESS,
                validation as unknown as Record<string, unknown>,
            );
        }
    }

    const status = (body.status || body.payment_status || '').toUpperCase();
    if (status === 'FAILED') {
        return finalizePayment(payment, PAYMENT_STATUS.FAILED, body);
    }
    if (status === 'CANCELLED') {
        return finalizePayment(payment, PAYMENT_STATUS.CANCELLED, body);
    }

    throw new ApiError(400, 'Payment could not be validated');
};

const validatePayment = async (tranId: string, valId?: string) => {
    const payment = await Payment.findOne({ tranId }).populate('order');
    if (!payment) {
        throw new ApiError(404, 'Payment transaction not found');
    }

    if (
        valId &&
        payment.status === PAYMENT_STATUS.PENDING &&
        Boolean(process.env.SSLCOMMERZ_STORE_ID)
    ) {
        const validation = await sslCommerzService.validatePayment(
            valId,
            payment.tranId,
            payment.amount,
        );

        if (
            validation.status === 'VALID' ||
            validation.status === 'VALIDATED'
        ) {
            await finalizePayment(
                payment,
                PAYMENT_STATUS.SUCCESS,
                validation as unknown as Record<string, unknown>,
            );
        }
    }

    return payment;
};

const getAllPayments = async (
    query: z.infer<typeof paginationQuerySchema> & { status?: PAYMENT_STATUS },
) => {
    const filter: QueryFilter<IPayment> = {};
    if (query.status) filter.status = query.status;

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
        Payment.find(filter)
            .populate('user', 'name email')
            .populate('order', 'status total')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(query.limit),
        Payment.countDocuments(filter),
    ]);

    return {
        items,
        meta: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit),
        },
    };
};

export const paymentService = {
    initiatePayment,
    handleIPN,
    validatePayment,
    getAllPayments,
};
