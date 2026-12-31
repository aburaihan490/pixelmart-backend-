import { QueryFilter } from 'mongoose';
import Order, { IOrder } from './order.model.js';
import Cart from '../cart/cart.model.js';
import Product from '../product/product.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ORDER_STATUS, PRODUCT_STATUS } from '../../constants/status.js';
import { emailService } from '../../services/email.service.js';
import { paginationQuerySchema } from '../../validators/common.validation.js';
import { z } from 'zod';

export type ListQuery = z.infer<typeof paginationQuerySchema> & {
    status?: ORDER_STATUS;
};

const createOrder = async (userId: string) => {
    const cart = await Cart.findOne({ user: userId });

    if (!cart || cart.items.length === 0) {
        throw new ApiError(400, 'Your cart is empty');
    }

    const productIds = cart.items.map((item) => item.product);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    const items = cart.items.map((item) => {
        const product = productMap.get(item.product.toString());
        if (!product || product.status !== PRODUCT_STATUS.APPROVED) {
            throw new ApiError(400, 'One or more products are no longer available');
        }

        return {
            product: product._id,
            seller: product.seller,
            name: product.name,
            fileKey: product.fileKey,
            price: product.discountPrice ?? product.regularPrice,
            quantity: item.quantity,
        };
    });

    const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
    );

    const order = await Order.create({
        user: userId,
        items,
        subtotal: total,
        total,
        status: ORDER_STATUS.PENDING,
    });

    cart.items = [];
    await cart.save();

    await emailService.sendEmail({
        to: 'buyer@pixelmart.local',
        subject: 'Order created',
        text: `Order ${order._id.toString()} created with total ${total} BDT`,
    });

    return order;
};

const listOrders = async (filter: QueryFilter<IOrder>, query: ListQuery) => {
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
        Order.find(filter)
            .populate('user', 'name email')
            .populate('items.product', 'name slug thumbnail')
            .populate('items.seller', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(query.limit),
        Order.countDocuments(filter),
    ]);

    return {
        items,
        meta: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit),
        },
    };
};

const getMyOrders = async (userId: string, query: ListQuery) => {
    const filter: QueryFilter<IOrder> = { user: userId };
    if (query.status) filter.status = query.status;
    return listOrders(filter, query);
};

const getAllOrders = async (query: ListQuery) => {
    const filter: QueryFilter<IOrder> = {};
    if (query.status) filter.status = query.status;
    return listOrders(filter, query);
};

const getOrderById = async (id: string) => {
    const order = await Order.findById(id);
    if (!order) {
        throw new ApiError(404, 'Order not found');
    }
    return order;
};

export const orderService = {
    createOrder,
    getMyOrders,
    getAllOrders,
    getOrderById,
};
