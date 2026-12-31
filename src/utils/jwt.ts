import { createRemoteJWKSet, jwtVerify, SignJWT, type JWTPayload } from 'jose';
import Env from '../config/env.config.js';

export interface TokenPayload extends JWTPayload {
    userId: string;
    role?: string;
}

let cachedJwksBase: string | null = null;
let remoteJWKS: ReturnType<typeof createRemoteJWKSet> | null = null;

const getJwksBaseUrl = (): string => {
    // Better Auth (with the jwt() plugin) exposes /api/auth/jwks on the client app.
    const base =
        process.env.CLIENT_URL || Env.frontend_url || Env.better_auth_url;

    if (!base) {
        throw new Error(
            'CLIENT_URL / FRONTEND_URL is not configured for JWKS verification',
        );
    }

    return base.replace(/\/+$/, '');
};

const getJWKS = () => {
    const base = getJwksBaseUrl();
    if (!remoteJWKS || cachedJwksBase !== base) {
        remoteJWKS = createRemoteJWKSet(new URL(`${base}/api/auth/jwks`));
        cachedJwksBase = base;
    }
    return remoteJWKS;
};

const getSharedSecret = (): Uint8Array | null => {
    const secret = Env.jwt_secret || Env.better_auth_secret;
    return secret ? new TextEncoder().encode(secret) : null;
};

const signToken = async (
    payload: Omit<TokenPayload, 'iat' | 'exp'>,
): Promise<string> => {
    const key = getSharedSecret();
    if (!key) {
        throw new Error('JWT_SECRET is not configured');
    }

    return new SignJWT({ ...payload })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d')
        .sign(key);
};

const extractUserId = (payload: JWTPayload): string | undefined => {
    // Better Auth JWTs carry the user id in `sub`; backend-issued tokens use `userId`.
    const value = payload.userId ?? payload.sub;
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

const verifyToken = async (token: string): Promise<TokenPayload> => {
    let payload: JWTPayload;

    try {
        // Primary: Better Auth JWT verified against the remote JWKS
        ({ payload } = await jwtVerify(token, getJWKS()));
    } catch {
        // Fallback: HS256 tokens signed with the shared JWT_SECRET
        const key = getSharedSecret();
        if (!key) {
            throw new Error('Invalid or expired token');
        }

        try {
            ({ payload } = await jwtVerify(token, key, { algorithms: ['HS256'] }));
        } catch {
            throw new Error('Invalid or expired token');
        }
    }

    const userId = extractUserId(payload);
    if (!userId) {
        throw new Error('Token is missing a user identifier');
    }

    return { ...payload, userId };
};

export { signToken, verifyToken };
