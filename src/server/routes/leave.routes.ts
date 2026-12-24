import { Router } from 'express';
import { LeaveController } from '../controllers/leave.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { applyLeaveSchema, calculateLeavePreviewSchema, updateLeaveStatusSchema, updateLeaveBalanceSchema } from '../schemas/leave.schema';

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

router.put(
  '/balances/:employeeId',
  requirePermission('leaves', 'write'),
  validate(updateLeaveBalanceSchema),
  LeaveController.updateBalance
);

router.post(
  '/calculate-preview',
  validate(calculateLeavePreviewSchema),
  LeaveController.calculatePreview
);

router.post(
  '/apply',
  validate(applyLeaveSchema),
  LeaveController.applyLeave
);

router.put(
  '/:id/status',
  requirePermission('leaves', 'write'),
  validate(updateLeaveStatusSchema),
  LeaveController.updateStatus
);

router.put(
  '/:id',
  requirePermission('leaves', 'write'),
  LeaveController.updateLeave
);

router.delete(
  '/:id',
  requirePermission('leaves', 'write'),
  LeaveController.deleteLeave
);

export default router;
