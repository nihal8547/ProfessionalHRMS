import { Router } from 'express';
import { ExpenseController } from '../controllers/expense.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { submitExpenseSchema, updateExpenseSchema } from '../schemas/expense.schema';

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
  validate(submitExpenseSchema),
  ExpenseController.submitExpense
);

router.put(
  '/:id',
  requirePermission('expenses', 'write'),
  validate(updateExpenseSchema),
  ExpenseController.updateExpense
);

router.delete(
  '/:id',
  requirePermission('expenses', 'write'),
  ExpenseController.deleteExpense
);

export default router;
