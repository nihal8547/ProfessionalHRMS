import { Router } from 'express';
import { ScheduleController } from '../controllers/schedule.controller';
import { requireAuth, requirePermission, requireRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/weekly',
  requirePermission('attendance', 'read'),
  ScheduleController.getWeeklySchedule
);

router.post(
  '/bulk-assign',
  requireRoles(['HR_MANAGER', 'LINE_MANAGER']),
  requirePermission('attendance', 'write'),
  ScheduleController.bulkAssignShifts
);

export default router;
