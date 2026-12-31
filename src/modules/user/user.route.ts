import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { userController } from './user.controller.js';
import { updateMeValidation } from './user.validation.js';

const router = Router();

router.get('/me', authenticate, catchAsync(userController.getMe));
router.patch(
    '/me',
    authenticate,
    validateRequest({ body: updateMeValidation }),
    catchAsync(userController.updateMe),
);

export default router;
