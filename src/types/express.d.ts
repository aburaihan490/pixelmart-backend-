import { JWTPayload } from 'jose';

declare global {
    namespace Express {
        interface Request {
            /**
             * Identity attached by `authenticate` after Better Auth JWT verification.
             *
             * Expected claims: `userId` (from `sub`), `role` (`buyer` | `seller` |
             * `admin`), `status` (`active` | `blocked`), `email`, `name`,
             * `emailVerified`. The index signature is permissive so existing
             * controllers/middlewares can read these claims without changing
             * `auth.middleware.ts`.
             */
            user?: JWTPayload & Record<string, any>;
        }
    }
}

export {};
