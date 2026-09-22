import { Router } from 'express';
import { ExpenseController } from '../controllers/expense.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  requirePermission('expenses', 'read'),
  ExpenseController.getExpenses
);

router.post(
  '/submit',
  requirePermission('expenses', 'write'),
  ExpenseController.submitExpense
);

export default router;
