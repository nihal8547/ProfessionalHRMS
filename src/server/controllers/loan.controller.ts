import { Request, Response, NextFunction } from 'express';
import { LoanService } from '../services/loan.service';

export class LoanController {
  public static async getLoans(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await LoanService.getLoans(companyId, req.query);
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

  public static async issueLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const loan = await LoanService.issueLoan(companyId, req.body, req.user!);
      res.status(201).json({ success: true, data: loan });
    } catch (error) {
      next(error);
    }
  }

  public static async updateLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const loan = await LoanService.updateLoan(companyId, req.params.id, req.body, req.user!);
      res.status(200).json({ success: true, data: loan });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      await LoanService.deleteLoan(companyId, req.params.id, req.user!);
      res.status(200).json({ success: true, message: 'Loan deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
