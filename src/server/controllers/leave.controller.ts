import { Request, Response, NextFunction } from 'express';
import { LeaveService } from '../services/leave.service';
import { LeaveBalanceService } from '../services/leave-balance.service';

export class LeaveController {
  public static async getLeaves(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await LeaveService.getLeaves(companyId, req.query);
      res.status(200).json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  public static async getBalances(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const balances = await LeaveBalanceService.getLeaveBalances(companyId);
      res.status(200).json({ success: true, data: balances });
    } catch (error) {
      next(error);
    }
  }

  public static async updateBalance(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { employeeId } = req.params;
      const result = await LeaveBalanceService.updateEmployeeLeaveBalance(companyId, employeeId, req.body);
      res.status(200).json({ success: true, data: result, message: 'Leave balance updated successfully' });
    } catch (error) {
      next(error);
    }
  }

  public static async applyLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const userId = req.user!.id;
      const result = await LeaveService.applyLeave(companyId, userId, req.body);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const { status, comment } = req.body;
      const adminId = req.user!.id;
      
      const result = await LeaveService.updateStatus(companyId, id, status, comment, adminId);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async updateLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await LeaveService.updateLeave(companyId, req.params.id, req.body);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async calculatePreview(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await LeaveService.calculateLeavePreview(companyId, req.body);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      await LeaveService.deleteLeave(companyId, req.params.id);
      res.status(200).json({ success: true, message: 'Leave request deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
