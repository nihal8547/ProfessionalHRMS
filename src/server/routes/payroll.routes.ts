import { Router } from 'express';
import { PayrollController } from '../controllers/payroll.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { lockPayrollSchema, generateSifSchema, updatePayrollStatusSchema } from '../schemas/payroll.schema';
import { requirePlanModule } from '../middlewares/plan-guard.middleware';

const router = Router();

router.use(requireAuth);

router.post(
  '/lock',
  requirePermission('payroll', 'write'),
  validate(lockPayrollSchema),
  PayrollController.lockPayroll
);

router.post(
  '/unlock',
  requirePermission('payroll', 'write'),
  validate(lockPayrollSchema),
  PayrollController.unlockPayroll
);

router.post(
  '/generate-sif',
  requirePermission('payroll', 'write'),
  requirePlanModule('WPS'),
  validate(generateSifSchema),
  PayrollController.generateSif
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
  validate(updatePayrollStatusSchema),
  PayrollController.updateStatus
);

export default router;
