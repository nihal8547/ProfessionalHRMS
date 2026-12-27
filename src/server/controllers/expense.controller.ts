import { Request, Response, NextFunction } from 'express';
import { ExpenseService } from '../services/expense.service';

export class ExpenseController {
  public static async getExpenses(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await ExpenseService.getExpenses(companyId, req.query);
      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        metrics: result.metrics
      });
    } catch (error) {
      next(error);
    }
  }

  public static async submitExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const expense = await ExpenseService.submitExpense(companyId, req.body, req.user!);
      res.status(201).json({ success: true, data: expense });
    } catch (error) {
      next(error);
    }
  }

  public static async updateExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const expense = await ExpenseService.updateExpense(companyId, req.params.id, req.body, req.user!);
      res.status(200).json({ success: true, data: expense });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      await ExpenseService.deleteExpense(companyId, req.params.id, req.user!);
      res.status(200).json({ success: true, message: 'Expense claim deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
