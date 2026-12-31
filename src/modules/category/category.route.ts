import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/role.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ROLE } from '../../constants/roles.js';
import { categoryController } from './category.controller.js';
import { createCategoryValidation } from './category.validation.js';

const router = Router();

router.get('/', catchAsync(categoryController.getAllCategories));
router.post(
    '/',
    authenticate,
    authorizeRoles(ROLE.ADMIN),
    validateRequest({ body: createCategoryValidation }),
    catchAsync(categoryController.createCategory),
);

export default router;
