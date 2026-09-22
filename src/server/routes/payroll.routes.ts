import { Router } from 'express';
import { PayrollController } from '../controllers/payroll.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post(
  '/lock',
  requirePermission('payroll', 'write'),
  PayrollController.lockPayroll
);

router.post(
  '/unlock',
  requirePermission('payroll', 'write'),
  PayrollController.unlockPayroll
);

router.get(
  '/monthly',
  requirePermission('payroll', 'read'),
  PayrollController.getMonthlyPayrolls
);

router.get(
  '/:id',
  requirePermission('payroll', 'read'),
  PayrollController.getPayrollById
);

router.get(
  '/:id/download-sif',
  requirePermission('payroll', 'read'),
  PayrollController.downloadSif
);

router.patch(
  '/:id/status',
  requirePermission('payroll', 'write'),
  PayrollController.updateStatus
);

export default router;
