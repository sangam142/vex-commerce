import { AuditLog } from '../models/AuditLog';
import { logger } from '../config/logger';

export function audit(params: {
  actor?: string;
  action: string;
  entity: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  ip?: string;
}): void {
  AuditLog.create(params).catch((e) => logger.warn(`audit write failed: ${e.message}`));
}
