import type { Request, Response, NextFunction } from 'express';

import { createRemoteJWKSet, jwtVerify } from 'jose';

import { ApiError } from '../utils/ApiError.js';
import { catchAsync } from '../utils/catchAsync.js';
import Env from '../config/env.config.js';

const JWKS = createRemoteJWKSet(new URL(`${Env.frontend_url}/api/auth/jwks`));

const getToken = (req: Request): string | undefined => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
        return undefined;
    }

    return authHeader.slice(7).trim() || undefined;
};

const authenticate = catchAsync(
    async (req: Request, _res: Response, next: NextFunction) => {
        const token = getToken(req);

        if (!token) {
            throw new ApiError(401, 'Authentication required');
        }

        let payload;

        try {
            const result = await jwtVerify(token, JWKS);

            payload = result.payload;
        } catch (error) {
            console.error('JWT Verification Error:', error);

            throw new ApiError(401, 'Invalid or expired token');
        }

        req.user = {
            userId: payload.sub,
            role: payload.role as string,
            email: payload.email as string,
            name: payload.name as string,
            status: payload.status as string,
            emailVerified: payload.emailVerified as boolean,
        };

        next();
    },
);

export { authenticate };
