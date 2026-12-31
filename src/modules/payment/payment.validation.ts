import { z } from 'zod';
import { objectIdSchema } from '../../validators/common.validation.js';

export const initiatePaymentValidation = z.object({
    orderId: objectIdSchema,
});

export const ipnValidation = z.object({
    tran_id: z.string().min(1),
    val_id: z.string().optional(),
    amount: z.coerce.number().optional(),
    status: z.string().optional(),
    payment_status: z.string().optional(),
    bank_tran_id: z.string().optional(),
});

export const validatePaymentParams = z.object({
    tranId: z.string().min(1),
});
