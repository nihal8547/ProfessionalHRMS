import { Request, Response, NextFunction } from 'express';
import { ApprovalService } from '../services/approval.service';
import { AppError } from '../middlewares/error.middleware';

export class ApprovalController {
  public static async getPendingApprovals(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const pendingItems = await ApprovalService.getPendingApprovals(companyId);
      res.status(200).json({ success: true, data: pendingItems });
    } catch (error) {
      next(error);
    }
  }

  public static async processAction(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { type, id } = req.params;
      const { action } = req.body;

      if (!['APPROVE', 'REJECT'].includes(action)) {
        throw new AppError('Invalid action. Must be APPROVE or REJECT', 400);
      }

      const result = await ApprovalService.processAction(type, id, action as any, companyId, req.user!);
      res.status(200).json({ success: true, data: result, message: `Successfully processed ${type} as ${action}` });
    } catch (error) {
      next(error);
    }
  }
}
