/**
 * Zod validation schemas for product requests.
 *
 * Every `body`, `query`, and `params` object is parsed by validateRequest before
 * it reaches a controller, so Mongoose and business logic only receive trusted,
 * coerced, and normalized data.
 */
import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from '../../validators/common.validation.js';
import { slugify } from '../category/category.validation.js';
import { ALLOWED_FILE_TYPES, MAX_PRODUCT_FILE_SIZE } from '../../constants/product.js';

/**
 * Shared field rules for creating (and partially updating) a product.
 * Prices are coerced from query/form strings, fileSize is capped at 100 MB,
 * and `fileType` must be one of the allowed private storage extensions.
 */
const createProductBaseSchema = z.object({
    name: z.string().trim().min(2).max(200),
    slug: z
        .string()
        .trim()
        .regex(/^[a-z0-9-]+$/)
        .optional(),
    category: objectIdSchema,
    shortDescription: z.string().trim().min(5).max(300),
    description: z.string().trim().min(10),
    thumbnail: z.string().trim().url('Thumbnail must be a valid URL'),
    previewImages: z
        .array(z.string().trim().url('Preview image must be a valid URL'))
        .optional()
        .default([]),
    fileKey: z.string().trim().min(1),
    fileType: z
        .string()
        .trim()
        .toLowerCase()
        .pipe(z.enum(ALLOWED_FILE_TYPES, 'Unsupported file type')),
    fileSize: z.coerce
        .number()
        .int()
        .min(1, 'File size must be greater than 0')
        .max(MAX_PRODUCT_FILE_SIZE, 'File must be 100 MB or smaller'),
    regularPrice: z.coerce.number().min(0),
    discountPrice: z.coerce.number().min(0).optional(),
    tags: z.array(z.string().trim().min(1)).optional().default([]),
});

/** POST /api/products: ensure a discount is actually a discount. */
export const createProductValidation = createProductBaseSchema.superRefine(
    (data, ctx) => {
        if (
            data.discountPrice !== undefined &&
            data.discountPrice >= data.regularPrice
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['discountPrice'],
                message: 'Discount price must be lower than regular price',
            });
        }
    },
);

/**
 * PATCH /api/products/:id: all create fields are optional.
 * `status` is accepted by the schema so admin tooling can pass it, but the
 * service strips it for non-admin callers (sellers cannot self-approve).
 */
export const updateProductValidation = createProductBaseSchema.partial().extend({
    status: z.enum(['pending', 'approved', 'rejected', 'archived']).optional(),
});

/**
 * GET /api/products (and /api/products/mine, /api/admin/products):
 * pagination + search + category/seller/price/rating/fileType filters + sorting.
 * `status` only takes effect for admins or sellers viewing their own listings;
 * the controller forces `approved` for all public catalog requests.
 */
export const productQueryValidation = paginationQuerySchema.extend({
    category: objectIdSchema.optional(),
    seller: objectIdSchema.optional(),
    search: z.string().trim().optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    // `rating` is accepted as a convenient alias for `minRating`.
    rating: z.coerce.number().min(0).max(5).optional(),
    fileType: z
        .string()
        .trim()
        .toLowerCase()
        .pipe(z.enum(ALLOWED_FILE_TYPES, 'Unsupported file type'))
        .optional(),
    sort: z
        .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'rating', 'best_selling'])
        .optional(),
    status: z.enum(['pending', 'approved', 'rejected', 'archived']).optional(),
});

/** Convert a human-readable product name into a URL-safe slug. */
export const generateSlug = (name: string): string => slugify(name);
