import { Router } from 'express';
import { RoleController } from '../controllers/role.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requirePermission('settings', 'read'),
  RoleController.getRoles
);

router.post(
  '/',
  requirePermission('settings', 'write'),
  RoleController.createRole
);

router.put(
  '/:id',
  requirePermission('settings', 'write'),
  RoleController.updateRole
);

router.delete(
  '/:id',
  requirePermission('settings', 'delete'),
  RoleController.deleteRole
);

router.post(
  '/:id/assign',
  requirePermission('settings', 'write'),
  RoleController.assignRole
);

export default router;
