import crypto from 'crypto';

const generateTransactionId = (): string => {
    const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
    const random = crypto.randomBytes(5).toString('hex').toUpperCase();
    return `PM${stamp}${random}`;
};

export { generateTransactionId };
