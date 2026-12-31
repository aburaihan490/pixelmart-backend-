import { Router } from 'express';

import userRoutes from '../modules/user/user.route.js';
import categoryRoutes from '../modules/category/category.route.js';
import productRoutes from '../modules/product/product.route.js';
import sellerRoutes from '../modules/seller/seller.route.js';
import cartRoutes from '../modules/cart/cart.route.js';
import orderRoutes from '../modules/order/order.route.js';
import paymentRoutes from '../modules/payment/payment.route.js';
import reviewRoutes from '../modules/review/review.route.js';
import adminRoutes from '../modules/admin/admin.route.js';

const router = Router();

router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/sellers', sellerRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', adminRoutes);

export default router;
