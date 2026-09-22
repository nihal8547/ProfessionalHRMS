import { Router } from 'express';
import { ShiftController } from '../controllers/shift.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requirePermission('attendance', 'read'),
  ShiftController.getShifts
);

router.post(
  '/',
  requirePermission('attendance', 'write'),
  ShiftController.createShift
);

router.put(
  '/:id',
  requirePermission('attendance', 'write'),
  ShiftController.updateShift
);

router.delete(
  '/:id',
  requirePermission('attendance', 'write'),
  ShiftController.deleteShift
);

export default router;
