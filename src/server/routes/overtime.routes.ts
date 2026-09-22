import { Router } from 'express';
import { OvertimeController } from '../controllers/overtime.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requirePermission('attendance', 'read'),
  OvertimeController.getOvertimes
);

router.post(
  '/',
  requirePermission('attendance', 'write'),
  OvertimeController.logOvertime
);

router.put(
  '/:id',
  requirePermission('attendance', 'write'),
  OvertimeController.updateOvertime
);

router.delete(
  '/:id',
  requirePermission('attendance', 'write'),
  OvertimeController.deleteOvertime
);

export default router;
