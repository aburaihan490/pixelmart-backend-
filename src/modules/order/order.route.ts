import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { orderController } from './order.controller.js';
import { orderQueryValidation } from './order.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', catchAsync(orderController.createOrder));
router.get(
    '/my-orders',
    validateRequest({ query: orderQueryValidation }),
    catchAsync(orderController.getMyOrders),
);

export default router;
