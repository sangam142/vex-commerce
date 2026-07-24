import { ErrorRequestHandler, RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError';
import { logger } from '../config/logger';
import { env } from '../config/env';

export const notFound: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let status = 500;
  let message = 'Internal server error';
  let details: unknown;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err?.name === 'CastError') {
    status = 400; message = 'Invalid identifier';
  } else if (err?.code === 11000) {
    status = 409; message = 'Duplicate value for a unique field';
  } else if (err?.name === 'VersionError') {
    status = 409; message = 'Concurrent update conflict, please retry';
  }

  if (status >= 500) logger.error(`${req.method} ${req.originalUrl} -> ${status}`, { error: err?.message, stack: err?.stack });
  else logger.warn(`${req.method} ${req.originalUrl} -> ${status} ${message}`);

  res.status(status).json({
    success: false,
    message,
    details,
    ...(env.isProd ? {} : { stack: err?.stack }),
  });
};
