/**
 * Product routes mounted at `/api/products` (see src/routes/index.ts).
 *
 * Middleware order follows the shared request flow:
 * authenticate / optionalAuthenticate -> authorizeRoles -> ownership
 * -> validateRequest (Zod) -> catchAsync(controller) -> service.
 *
 * Note: static paths (`/upload`, `/mine`) are registered before `/:id` so
 * Express never treats them as a product id.
 */
import express, { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { optionalAuthenticate } from '../../middlewares/optionalAuth.middleware.js';
import { authorizeRoles } from '../../middlewares/role.middleware.js';
import { requireProductOwnership } from '../../middlewares/ownership.middleware.js';
import { validateRequest } from '../../middlewares/validateRequest.middleware.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ROLE } from '../../constants/roles.js';
import { MAX_PRODUCT_FILE_SIZE } from '../../constants/product.js';
import { idParamSchema } from '../../validators/common.validation.js';
import { productController } from './product.controller.js';
import {
    createProductValidation,
    productQueryValidation,
    updateProductValidation,
} from './product.validation.js';

const router = Router();

/** Seller/admin uploads the private digital file before creating the product. */
router.post(
    '/upload',
    authenticate,
    authorizeRoles(ROLE.SELLER, ROLE.ADMIN),
    express.raw({ type: () => true, limit: MAX_PRODUCT_FILE_SIZE + 1024 }),
    catchAsync(productController.uploadProductFile),
);

/**
 * GET /api/products/mine — authenticated seller/admin fetches their OWN products
 * in every status (including pending/rejected/archived) with pagination,
 * search, status filter and sorting.
 */
router.get(
    '/mine',
    authenticate,
    authorizeRoles(ROLE.SELLER, ROLE.ADMIN),
    validateRequest({ query: productQueryValidation }),
    catchAsync(productController.getMyProducts),
);

/**
 * GET /api/products — public catalog (approved only). Optional auth lets an
 * authenticated seller see all statuses of their own listings via ?seller=<id>.
 */
router.get(
    '/',
    optionalAuthenticate,
    validateRequest({ query: productQueryValidation }),
    catchAsync(productController.getProducts),
);

/** GET /api/products/:id — single product details. */
router.get(
    '/:id',
    validateRequest({ params: idParamSchema }),
    catchAsync(productController.getProductById),
);

/** POST /api/products — create a listing (seller submissions start as pending). */
router.post(
    '/',
    authenticate,
    authorizeRoles(ROLE.SELLER, ROLE.ADMIN),
    validateRequest({ body: createProductValidation }),
    catchAsync(productController.createProduct),
);

/** PATCH /api/products/:id — only the owning seller or an admin may edit. */
router.patch(
    '/:id',
    authenticate,
    requireProductOwnership,
    validateRequest({ params: idParamSchema, body: updateProductValidation }),
    catchAsync(productController.updateProduct),
);

/** DELETE /api/products/:id — only the owning seller or an admin may delete. */
router.delete(
    '/:id',
    authenticate,
    requireProductOwnership,
    validateRequest({ params: idParamSchema }),
    catchAsync(productController.deleteProduct),
);

export default router;
