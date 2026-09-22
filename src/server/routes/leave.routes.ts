import { Router } from 'express';
import { LeaveController } from '../controllers/leave.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requirePermission('leaves', 'read'),
  LeaveController.getLeaves
);

router.get(
  '/balances',
  requirePermission('leaves', 'read'),
  LeaveController.getBalances
);

router.post(
  '/apply',
  LeaveController.applyLeave
);

router.put(
  '/:id/status',
  requirePermission('leaves', 'write'),
  LeaveController.updateStatus
);

export default router;
