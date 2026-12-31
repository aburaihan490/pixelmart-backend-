import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { reviewService } from './review.service.js';

const createReview = async (req: Request, res: Response) => {
    const review = await reviewService.createReview(req.user!.userId, req.body);
    return ApiResponse.created(res, 'Review created successfully', review);
};

const updateReview = async (req: Request, res: Response) => {
    const review = await reviewService.updateReview(String(req.params.id), req.body);
    return ApiResponse.ok(res, 'Review updated successfully', review);
};

const deleteReview = async (req: Request, res: Response) => {
    await reviewService.deleteReview(String(req.params.id));
    return ApiResponse.ok(res, 'Review deleted successfully');
};

const getAllReviews = async (_req: Request, res: Response) => {
    const reviews = await reviewService.getAllReviews();
    return ApiResponse.ok(res, 'Reviews fetched successfully', reviews);
};

export const reviewController = {
    createReview,
    updateReview,
    deleteReview,
    getAllReviews,
};
