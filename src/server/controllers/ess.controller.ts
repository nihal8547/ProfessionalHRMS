import { Request, Response, NextFunction } from 'express';
import { EssService } from '../services/ess.service';

export class EssController {
  public static async getDashboardMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const metrics = await EssService.getDashboardMetrics(userId);
      res.status(200).json({ success: true, data: metrics });
    } catch (error) {
      next(error);
    }
  }

  public static async getMyPayslips(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const payslips = await EssService.getMyPayslips(userId);
      res.status(200).json({ success: true, data: payslips });
    } catch (error) {
      next(error);
    }
  }

  public static async getMyLeaves(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const leaves = await EssService.getMyLeaves(userId);
      res.status(200).json({ success: true, data: leaves });
    } catch (error) {
      next(error);
    }
  }

  public static async submitLeaveRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const leave = await EssService.submitLeaveRequest(userId, req.body);
      res.status(201).json({ success: true, data: leave });
    } catch (error) {
      next(error);
    }
  }

  public static async cancelLeaveRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      await EssService.cancelLeaveRequest(userId, id);
      res.status(200).json({ success: true, message: 'Leave request cancelled successfully' });
    } catch (error) {
      next(error);
    }
  }
}
