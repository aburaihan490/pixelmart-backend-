import { Types } from 'mongoose';
import Review from './review.model.js';
import Product from '../product/product.model.js';
import Order from '../order/order.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ORDER_STATUS, PRODUCT_STATUS } from '../../constants/status.js';

interface ReviewInput {
    product: string;
    rating: number;
    comment: string;
}

const updateProductRating = async (productId: string): Promise<void> => {
    const result = await Review.aggregate([
        { $match: { product: new Types.ObjectId(productId), status: 'approved' } },
        { $group: { _id: '$product', average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    await Product.findByIdAndUpdate(productId, {
        rating: result[0] ? Math.round(result[0].average * 10) / 10 : 0,
    });
};

const createReview = async (userId: string, input: ReviewInput) => {
    const product = await Product.findById(input.product);
    if (!product || product.status !== PRODUCT_STATUS.APPROVED) {
        throw new ApiError(404, 'Product not found');
    }

    const purchased = await Order.exists({
        user: userId,
        status: {
            $in: [ORDER_STATUS.PAID, ORDER_STATUS.PROCESSING, ORDER_STATUS.COMPLETED],
        },
        'items.product': product._id,
    });

    if (!purchased) {
        throw new ApiError(403, 'You can only review products you have purchased');
    }

    const existing = await Review.findOne({ user: userId, product: input.product });
    if (existing) {
        throw new ApiError(409, 'You have already reviewed this product');
    }

    const review = await Review.create({ ...input, user: userId });
    await updateProductRating(input.product);

    return review;
};

const updateReview = async (
    id: string,
    input: Partial<Pick<ReviewInput, 'rating' | 'comment'>>,
) => {
    const review = await Review.findByIdAndUpdate(id, input, {
        new: true,
        runValidators: true,
    });

    if (!review) {
        throw new ApiError(404, 'Review not found');
    }

    await updateProductRating(review.product.toString());

    return review;
};

const deleteReview = async (id: string) => {
    const review = await Review.findByIdAndDelete(id);
    if (!review) {
        throw new ApiError(404, 'Review not found');
    }

    await updateProductRating(review.product.toString());

    return review;
};

const getAllReviews = async () => {
    return Review.find()
        .populate('user', 'name email')
        .populate('product', 'name slug')
        .sort({ createdAt: -1 });
};

export const reviewService = {
    createReview,
    updateReview,
    deleteReview,
    getAllReviews,
};
