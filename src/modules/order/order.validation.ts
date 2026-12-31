import { z } from 'zod';
import { paginationQuerySchema } from '../../validators/common.validation.js';

export const orderQueryValidation = paginationQuerySchema.extend({
    status: z
        .enum(['pending', 'paid', 'processing', 'completed', 'cancelled', 'failed'])
        .optional(),
});
