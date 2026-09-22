import { Router } from 'express';
import { SettlementController } from '../controllers/settlement.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post(
  '/calculate-preview',
  requirePermission('settlements', 'read'),
  SettlementController.calculatePreview
);

router.post(
  '/finalize',
  requirePermission('settlements', 'write'),
  SettlementController.finalizeSettlement
);

router.get(
  '/:employeeId',
  requirePermission('settlements', 'read'),
  SettlementController.getEmployeeSettlement
);

export default router;
