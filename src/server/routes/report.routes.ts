import { Router } from 'express';
import { ReportController } from '../controllers/report.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// Protect all report routes with authentication
router.use(requireAuth);

router.get('/summary', ReportController.getSummary);
router.get('/headcount', ReportController.getHeadcount);
router.get('/leaves', ReportController.getLeaves);
router.get('/attendance', ReportController.getAttendance);
router.get('/salary', ReportController.getSalary);
router.get('/employees', ReportController.getEmployees);

export default router;
