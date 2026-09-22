import { Router } from 'express';
import { AttendanceController } from '../controllers/attendance.controller';
import { requireAuth, requireRoles } from '../middlewares/auth.middleware';

import multer from 'multer';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(requireAuth);

router.post(
  '/sync',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER']),
  AttendanceController.syncBiometric
);

router.post(
  '/upload-csv',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER']),
  upload.single('file'),
  AttendanceController.uploadCSV
);

router.post(
  '/log',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER']),
  AttendanceController.logAttendance
);

router.get(
  '/daily',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER', 'LINE_MANAGER']),
  AttendanceController.getDailyAttendance
);

router.get(
  '/monthly-summary/:employeeId',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER', 'LINE_MANAGER']),
  AttendanceController.getMonthlySummary
);

export default router;
