import { z } from 'zod';
import { objectIdSchema } from '../../validators/common.validation.js';

export const createReviewValidation = z.object({
    product: objectIdSchema,
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().min(3).max(1000),
});

export const updateReviewValidation = z.object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    comment: z.string().trim().min(3).max(1000).optional(),
});
