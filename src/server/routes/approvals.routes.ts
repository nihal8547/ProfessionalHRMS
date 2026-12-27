import { Router } from 'express';
import { ApprovalController } from '../controllers/approval.controller';
import { requireAuth, requireApprover } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);
router.use(requireApprover);

router.get('/pending', ApprovalController.getPendingApprovals);
router.post('/:type/:id/action', ApprovalController.processAction);

export default router;
