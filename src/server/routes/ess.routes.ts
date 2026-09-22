import { Router } from 'express';
import { EssController } from '../controllers/ess.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// All ESS routes are strictly protected by authentication.
// The controller relies on req.user!.id to fetch their specific Employee record.
router.use(requireAuth);

router.get('/dashboard', EssController.getDashboardMetrics);
router.get('/payslips', EssController.getMyPayslips);
router.get('/leaves', EssController.getMyLeaves);
router.post('/leaves', EssController.submitLeaveRequest);
router.delete('/leaves/:id', EssController.cancelLeaveRequest);

export default router;
