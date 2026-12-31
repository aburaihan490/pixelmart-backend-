import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { sellerController } from './seller.controller.js';
import { sellerApplyValidation } from './seller.validation.js';

const router = Router();

router.post(
    '/apply',
    authenticate,
    validateRequest({ body: sellerApplyValidation }),
    catchAsync(sellerController.apply),
);

router.get(
    '/application',
    authenticate,
    catchAsync(sellerController.getApplication),
);

export default router;
