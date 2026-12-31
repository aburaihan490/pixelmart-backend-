import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { paymentService } from './payment.service.js';

const initiatePayment = async (req: Request, res: Response) => {
    const result = await paymentService.initiatePayment(
        req.user!.userId,
        req.body.orderId,
    );
    return ApiResponse.ok(res, 'Payment initiated successfully', result);
};

const ipn = async (req: Request, res: Response) => {
    const result = await paymentService.handleIPN(req.body);
    return ApiResponse.ok(res, 'IPN processed successfully', result);
};

const validatePayment = async (req: Request, res: Response) => {
    const valId =
        typeof req.query.val_id === 'string' ? req.query.val_id : undefined;
    const payment = await paymentService.validatePayment(
        String(req.params.tranId),
        valId,
    );
    return ApiResponse.ok(res, 'Payment status fetched', payment);
};

const getAllPayments = async (req: Request, res: Response) => {
    const result = await paymentService.getAllPayments(
        req.query as unknown as Parameters<
            typeof paymentService.getAllPayments
        >[0],
    );
    return ApiResponse.ok(res, 'Payments fetched successfully', result);
};

export const paymentController = {
    initiatePayment,
    ipn,
    validatePayment,
    getAllPayments,
};
