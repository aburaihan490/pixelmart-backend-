import { z } from 'zod';
import { objectIdSchema } from '../../validators/common.validation.js';

export const addToCartValidation = z
    .object({
        product: objectIdSchema,
        quantity: z.coerce.number().int().min(1).max(100).optional().default(1),
        action: z.enum(['add', 'update', 'remove']).optional().default('add'),
    })
    .strict();
