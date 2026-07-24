import crypto from 'crypto';

export const randomToken = (bytes = 40) => crypto.randomBytes(bytes).toString('hex');
export const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
export const generateOtp = () => String(crypto.randomInt(100000, 1000000));
export const uuid = () => crypto.randomUUID();
