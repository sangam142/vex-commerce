import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { logger } from './config/logger';
import { apiLimiter } from './middlewares/rateLimiter';
import { notFound, errorHandler } from './middlewares/error';
import v1Routes from './routes/v1';
import { stripeWebhook } from './controllers/payment.controller';
import { openapiSpec } from './docs/openapi';

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.clientUrl, credentials: true }));

// Stripe needs the raw body for signature verification — mount before json parser.
app.post('/api/v1/payments/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(compression());
app.use(mongoSanitize());
app.use(morgan('tiny', { stream: { write: (msg) => logger.http?.(msg.trim()) ?? logger.debug(msg.trim()) } }));

app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));
app.use('/uploads', express.static(path.resolve(env.uploadDir)));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));

app.use('/api', apiLimiter);
app.use('/api/v1', v1Routes);

app.use(notFound);
app.use(errorHandler);

export default app;
