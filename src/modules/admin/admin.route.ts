import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/role.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ROLE } from '../../constants/roles.js';
import { idParamSchema, paginationQuerySchema } from '../../validators/common.validation.js';
import { userController } from '../user/user.controller.js';
import { updateRoleValidation } from '../user/user.validation.js';
import { sellerController } from '../seller/seller.controller.js';
import { rejectSellerValidation } from '../seller/seller.validation.js';
import { productController } from '../product/product.controller.js';
import { productQueryValidation } from '../product/product.validation.js';
import { orderController } from '../order/order.controller.js';
import { orderQueryValidation } from '../order/order.validation.js';
import { paymentController } from '../payment/payment.controller.js';
import { reviewController } from '../review/review.controller.js';
import { adminController } from './admin.controller.js';

const router = Router();

router.use(authenticate, authorizeRoles(ROLE.ADMIN));

// Users
router.get('/users', catchAsync(userController.getAllUsers));
router.patch(
    '/users/:id/role',
    validateRequest({ params: idParamSchema, body: updateRoleValidation }),
    catchAsync(userController.updateUserRole),
);
router.patch(
    '/users/:id/block',
    validateRequest({ params: idParamSchema }),
    catchAsync(userController.blockUser),
);
router.patch(
    '/users/:id/unblock',
    validateRequest({ params: idParamSchema }),
    catchAsync(userController.unblockUser),
);

// Sellers
router.get('/sellers', catchAsync(sellerController.getAllApplications));
router.patch(
    '/sellers/:id/approve',
    validateRequest({ params: idParamSchema }),
    catchAsync(sellerController.approveApplication),
);
router.patch(
    '/sellers/:id/reject',
    validateRequest({
        params: idParamSchema,
        body: rejectSellerValidation,
    }),
    catchAsync(sellerController.rejectApplication),
);

// Products
router.get(
    '/products',
    validateRequest({ query: productQueryValidation }),
    catchAsync(productController.getAdminProducts),
);
router.patch(
    '/products/:id/approve',
    validateRequest({ params: idParamSchema }),
    catchAsync(productController.approveProduct),
);
router.patch(
    '/products/:id/reject',
    validateRequest({ params: idParamSchema }),
    catchAsync(productController.rejectProduct),
);

// Orders
router.get(
    '/orders',
    validateRequest({ query: orderQueryValidation }),
    catchAsync(orderController.getAllOrders),
);

// Payments
router.get(
    '/payments',
    validateRequest({ query: paginationQuerySchema }),
    catchAsync(paymentController.getAllPayments),
);

// Reviews
router.get('/reviews', catchAsync(reviewController.getAllReviews));

// Dashboard
router.get('/dashboard', catchAsync(adminController.getDashboard));

export default router;
