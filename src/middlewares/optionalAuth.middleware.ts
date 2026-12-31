import type { Request, Response, NextFunction } from 'express';

import { authenticate } from './auth.middleware.js';

/**
 * Optional JWT authentication for routes that serve both guests and signed-in users.
 *
 * - No Bearer token  -> call next() immediately (guest request).
 * - Valid Bearer token -> delegate to the existing strict `authenticate` middleware,
 *   which verifies the Better Auth JWT and attaches `req.user`.
 * - Any verification failure (invalid/expired token, JWKS unreachable) -> continue
 *   as a guest so a stale token or auth outage never breaks the public catalog.
 *
 * Kept in its own file so `auth.middleware.ts` remains unchanged.
 */
const optionalAuthenticate = (
    req: Request,
    res: Response,
    next: NextFunction,
): void => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;

    if (!token) {
        next();
        return;
    }

    // Our callback replaces `authenticate`'s next: on success `req.user` is
    // attached, on any verification failure it stays undefined (guest access).
    authenticate(req, res, () => {
        next();
    });
};

export { optionalAuthenticate };
