import { Request, Response, NextFunction } from 'express';
import { ExpenseService } from '../services/expense.service';

export class ExpenseController {
  public static async getExpenses(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const expenses = await ExpenseService.getExpenses(companyId);
      res.status(200).json({ success: true, data: expenses });
    } catch (error) {
      next(error);
    }
  }

  public static async submitExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const expense = await ExpenseService.submitExpense(companyId, req.body);
      res.status(201).json({ success: true, data: expense });
    } catch (error) {
      next(error);
    }
  }
}
