import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { paymentLimiter } from '../../middlewares/rateLimit.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { paymentController } from './payment.controller.js';
import {
    initiatePaymentValidation,
    ipnValidation,
    validatePaymentParams,
} from './payment.validation.js';

const router = Router();

router.post(
    '/initiate',
    authenticate,
    paymentLimiter,
    validateRequest({ body: initiatePaymentValidation }),
    catchAsync(paymentController.initiatePayment),
);

router.post(
    '/ipn',
    paymentLimiter,
    validateRequest({ body: ipnValidation }),
    catchAsync(paymentController.ipn),
);

router.get(
    '/validate/:tranId',
    validateRequest({ params: validatePaymentParams }),
    catchAsync(paymentController.validatePayment),
);

export default router;
