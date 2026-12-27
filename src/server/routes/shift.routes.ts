import { Router } from 'express';
import { ShiftController } from '../controllers/shift.controller';
import { requireAuth, requirePermission, requireRoles } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createShiftSchema, updateShiftSchema } from '../schemas/shift.schema';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requirePermission('attendance', 'read'),
  ShiftController.getShifts
);

router.post(
  '/',
  requireRoles(['HR_MANAGER', 'LINE_MANAGER']),
  requirePermission('attendance', 'write'),
  validate(createShiftSchema),
  ShiftController.createShift
);

router.put(
  '/:id',
  requireRoles(['HR_MANAGER', 'LINE_MANAGER']),
  requirePermission('attendance', 'write'),
  validate(updateShiftSchema),
  ShiftController.updateShift
);

router.delete(
  '/:id',
  requireRoles(['HR_MANAGER', 'LINE_MANAGER']),
  requirePermission('attendance', 'write'),
  ShiftController.deleteShift
);

export default router;
