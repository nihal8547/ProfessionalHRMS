import { Request, Response, NextFunction } from 'express';
import { LoanService } from '../services/loan.service';

export class LoanController {
  public static async getLoans(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const loans = await LoanService.getLoans(companyId);
      res.status(200).json({ success: true, data: loans });
    } catch (error) {
      next(error);
    }
  }

  public static async issueLoan(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const loan = await LoanService.issueLoan(companyId, req.body);
      res.status(201).json({ success: true, data: loan });
    } catch (error) {
      next(error);
    }
  }
}
