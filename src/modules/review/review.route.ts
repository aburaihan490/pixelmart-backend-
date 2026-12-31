import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireReviewOwnership } from '../../middlewares/ownership.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { idParamSchema } from '../../validators/common.validation.js';
import { reviewController } from './review.controller.js';
import {
    createReviewValidation,
    updateReviewValidation,
} from './review.validation.js';

const router = Router();

router.use(authenticate);

router.post(
    '/',
    validateRequest({ body: createReviewValidation }),
    catchAsync(reviewController.createReview),
);

router.patch(
    '/:id',
    requireReviewOwnership,
    validateRequest({ params: idParamSchema, body: updateReviewValidation }),
    catchAsync(reviewController.updateReview),
);

router.delete(
    '/:id',
    requireReviewOwnership,
    validateRequest({ params: idParamSchema }),
    catchAsync(reviewController.deleteReview),
);

export default router;
