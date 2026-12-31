import { z } from 'zod';
import { USER_ROLES } from '../../constants/roles.js';

export const updateMeValidation = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    bio: z.string().trim().max(500).optional(),
    image: z.string().trim().max(1000).optional(),
});

export const updateRoleValidation = z.object({
    role: z.enum(USER_ROLES as [string, ...string[]]),
});
