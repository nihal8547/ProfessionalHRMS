import { Request, Response, NextFunction } from 'express';
import { GratuityService } from '../services/gratuity.service';

export class SettlementController {
  public static async calculatePreview(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const preview = await GratuityService.calculatePreview(companyId, req.body);
      res.status(200).json({ success: true, data: preview });
    } catch (error) {
      next(error);
    }
  }

  public static async finalizeSettlement(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const settlement = await GratuityService.finalizeSettlement(companyId, req.body);
      res.status(201).json({ success: true, data: settlement });
    } catch (error) {
      next(error);
    }
  }

  public static async getEmployeeSettlement(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const settlement = await GratuityService.getSettlementByEmployeeId(companyId, req.params.employeeId);
      res.status(200).json({ success: true, data: settlement });
    } catch (error) {
      next(error);
    }
  }
}
