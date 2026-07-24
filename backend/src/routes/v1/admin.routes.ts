import { Router } from 'express';
import * as admin from '../../controllers/admin.controller';
import { requireAuth } from '../../middlewares/auth';
import { requireRole, requirePermission } from '../../middlewares/rbac';

const router = Router();

router.use(requireAuth);
router.get('/users', requirePermission('user:manage'), admin.listUsers);
router.patch('/users/:id/role', requirePermission('user:manage'), admin.updateUserRole);
router.patch('/users/:id/toggle-active', requirePermission('user:manage'), admin.toggleUserActive);
router.get('/stores', requireRole('admin'), admin.listStores);
router.get('/dashboard', requireRole('admin'), admin.dashboard);
router.get('/audit-logs', requireRole('admin'), admin.auditLogs);

export default router;
