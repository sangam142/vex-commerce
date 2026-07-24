import dotenv from 'dotenv';
dotenv.config();

const num = (v: string | undefined, d: number) => (v ? parseInt(v, 10) : d);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: num(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // Public base URL of the API itself — used to build OAuth redirect URIs.
  serverUrl: process.env.SERVER_URL || `http://localhost:${num(process.env.PORT, 5000)}`,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/vex_commerce',
  redisUrl: process.env.REDIS_URL || '',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
    accessTtl: num(process.env.ACCESS_TOKEN_TTL_SECONDS, 900),
    refreshTtl: num(process.env.REFRESH_TOKEN_TTL_SECONDS, 604800),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: num(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'VEX Marketplace <no-reply@vex.local>',
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  },
  oauth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID || '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    },
  },
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  currency: process.env.CURRENCY || 'INR',
};
