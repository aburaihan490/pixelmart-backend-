import type { ROLE } from '../constants/roles.js';
import type { USER_STATUS } from '../constants/status.js';

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedResult<T> {
    items: T[];
    meta: PaginationMeta;
}

export interface AuthenticatedUser {
    userId: string;
    role: ROLE;
    status: USER_STATUS;
    email: string;
    name: string;
}
