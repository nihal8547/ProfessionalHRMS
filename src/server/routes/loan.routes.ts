import { Router } from 'express';
import { LoanController } from '../controllers/loan.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { issueLoanSchema, updateLoanSchema } from '../schemas/loan.schema';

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
  validate(issueLoanSchema),
  LoanController.issueLoan
);

router.put(
  '/:id',
  requirePermission('loans', 'write'),
  validate(updateLoanSchema),
  LoanController.updateLoan
);

router.delete(
  '/:id',
  requirePermission('loans', 'write'),
  LoanController.deleteLoan
);

export default router;
