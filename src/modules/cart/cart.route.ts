import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { cartController } from './cart.controller.js';
import { addToCartValidation } from './cart.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', catchAsync(cartController.getCart));
router.post(
    '/',
    validateRequest({ body: addToCartValidation }),
    catchAsync(cartController.addToCart),
);

export default router;
