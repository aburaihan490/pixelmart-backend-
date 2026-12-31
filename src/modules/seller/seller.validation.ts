import { z } from 'zod';
import { slugify } from '../category/category.validation.js';

export const sellerApplyValidation = z.object({
    shopName: z.string().trim().min(2).max(120),
    shopSlug: z
        .string()
        .trim()
        .regex(/^[a-z0-9-]+$/)
        .optional(),
    description: z.string().trim().min(10).max(2000),
    phone: z.string().trim().min(6).max(20),
    address: z.string().trim().min(5).max(300),
    documents: z.array(z.string().trim()).optional().default([]),
});

export const rejectSellerValidation = z.object({
    reason: z.string().trim().min(3).max(500),
});

export const generateShopSlug = (name: string): string => slugify(name);
