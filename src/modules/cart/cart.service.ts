import Cart from './cart.model.js';
import Product from '../product/product.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { PRODUCT_STATUS } from '../../constants/status.js';

interface CartActionInput {
    product: string;
    quantity: number;
    action: 'add' | 'update' | 'remove';
}

const getCart = async (userId: string) => {
    let cart = await Cart.findOne({ user: userId }).populate({
        path: 'items.product',
        select: 'name slug thumbnail regularPrice discountPrice status seller',
    });

    if (!cart) {
        cart = await Cart.create({ user: userId, items: [] });
    }

    return cart;
};

const modifyCart = async (userId: string, input: CartActionInput) => {
    const product = await Product.findById(input.product);
    if (!product || product.status !== PRODUCT_STATUS.APPROVED) {
        throw new ApiError(404, 'Product not available');
    }

    const cart = await Cart.findOne({ user: userId });
    const items = cart ? [...cart.items] : [];
    const index = items.findIndex(
        (item) => item.product.toString() === input.product,
    );

    if (input.action === 'remove') {
        if (index !== -1) items.splice(index, 1);
    } else if (input.action === 'update') {
        if (index === -1) {
            throw new ApiError(404, 'Product is not in your cart');
        }
        if (input.quantity <= 0) {
            items.splice(index, 1);
        } else {
            items[index].quantity = input.quantity;
        }
    } else if (index !== -1) {
        items[index].quantity += input.quantity;
    } else {
        items.push({ product: product._id, quantity: input.quantity });
    }

    const updated = await Cart.findOneAndUpdate(
        { user: userId },
        { items },
        { new: true, upsert: true, runValidators: true },
    ).populate({
        path: 'items.product',
        select: 'name slug thumbnail regularPrice discountPrice status seller',
    });

    return updated;
};

export const cartService = { getCart, modifyCart };
