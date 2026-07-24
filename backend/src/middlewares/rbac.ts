import { RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError';
import { Permission, Role, roleHasPermission } from '../types/rbac';

export const requireRole = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden(`Requires role: ${roles.join(' or ')}`));
  next();
};

export const requirePermission = (permission: Permission): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roleHasPermission(req.user.role, permission)) return next(ApiError.forbidden(`Missing permission: ${permission}`));
  next();
};
