import { Router } from 'express';
import { OvertimeController } from '../controllers/overtime.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { logOvertimeSchema, logBulkOvertimeSchema, updateOvertimeSchema } from '../schemas/overtime.schema';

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
  validate(logOvertimeSchema),
  OvertimeController.logOvertime
);

router.post(
  '/bulk',
  requirePermission('attendance', 'write'),
  validate(logBulkOvertimeSchema),
  OvertimeController.logBulkOvertime
);

router.put(
  '/:id',
  requirePermission('attendance', 'write'),
  validate(updateOvertimeSchema),
  OvertimeController.updateOvertime
);

router.delete(
  '/:id',
  requirePermission('attendance', 'write'),
  OvertimeController.deleteOvertime
);

export default router;
