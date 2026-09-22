import { Router } from 'express';
import { ApprovalController } from '../controllers/approval.controller';
import { requireAuth, requireRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);
router.use(requireRoles(['SUPER_ADMIN', 'HR_MANAGER', 'LINE_MANAGER']));

router.get('/pending', ApprovalController.getPendingApprovals);
router.post('/:type/:id/action', ApprovalController.processAction);

export default router;
