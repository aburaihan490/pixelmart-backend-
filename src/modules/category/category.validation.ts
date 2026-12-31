import { z } from 'zod';

export const createCategoryValidation = z.object({
    name: z.string().trim().min(2).max(100),
    slug: z
        .string()
        .trim()
        .min(2)
        .max(120)
        .regex(/^[a-z0-9-]+$/, 'Slug may contain lowercase letters, numbers and hyphens')
        .optional(),
    description: z.string().trim().max(500).optional(),
    image: z.string().trim().optional(),
});

export const slugify = (value: string): string =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
