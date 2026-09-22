import { Request, Response, NextFunction } from 'express';
import { DashboardService } from '../services/dashboard.service';

export class DashboardController {
  public static async getMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const metrics = await DashboardService.getMetrics(companyId);
      res.json({ success: true, data: metrics });
    } catch (error) {
      next(error);
    }
  }
}
