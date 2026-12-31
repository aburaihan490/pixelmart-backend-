import { Request, Response, NextFunction } from 'express';
import { ROLE } from '../constants/roles.js';
import { ApiError } from '../utils/ApiError.js';
import { catchAsync } from '../utils/catchAsync.js';
import Product from '../modules/product/product.model.js';
import Review from '../modules/review/review.model.js';

const requireSelfOrAdmin = (
    req: Request,
    _res: Response,
    next: NextFunction,
): void => {
    if (!req.user) {
        return next(new ApiError(401, 'Authentication required'));
    }

    if (req.params.id !== req.user.userId && req.user.role !== ROLE.ADMIN) {
        return next(new ApiError(403, 'You can only access your own resource'));
    }

    next();
};

const requireProductOwnership = catchAsync(
    async (req: Request, _res: Response, next: NextFunction) => {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            throw new ApiError(404, 'Product not found');
        }

        if (
            product.seller.toString() !== req.user.userId &&
            req.user.role !== ROLE.ADMIN
        ) {
            throw new ApiError(403, 'You do not own this product');
        }

        next();
    },
);

const requireReviewOwnership = catchAsync(
    async (req: Request, _res: Response, next: NextFunction) => {
        if (!req.user) {
            throw new ApiError(401, 'Authentication required');
        }

        const review = await Review.findById(req.params.id);

        if (!review) {
            throw new ApiError(404, 'Review not found');
        }

        if (
            review.user.toString() !== req.user.userId &&
            req.user.role !== ROLE.ADMIN
        ) {
            throw new ApiError(403, 'You do not own this review');
        }

        next();
    },
);

export {
    requireSelfOrAdmin,
    requireProductOwnership,
    requireReviewOwnership,
};
