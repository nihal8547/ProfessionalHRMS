import { Router } from 'express';
import { LoanController } from '../controllers/loan.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requirePermission('loans', 'read'),
  LoanController.getLoans
);

router.post(
  '/issue',
  requirePermission('loans', 'write'),
  LoanController.issueLoan
);

export default router;
