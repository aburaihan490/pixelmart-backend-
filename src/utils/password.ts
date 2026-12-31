import crypto from 'crypto';

const hashPassword = (password: string): string => {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
};

const comparePassword = (password: string, stored: string): boolean => {
    const [salt, hash] = stored.split(':');

    if (!salt || !hash) {
        return false;
    }

    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');

    if (derived.length !== expected.length) {
        return false;
    }

    return crypto.timingSafeEqual(derived, expected);
};

export { hashPassword, comparePassword };
