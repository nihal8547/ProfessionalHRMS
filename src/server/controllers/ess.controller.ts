import { Request, Response, NextFunction } from 'express';
import { AttendanceQrService } from '../services/attendance-qr.service';
import { EssService } from '../services/ess.service';

export class EssController {
  public static async getMyProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user!.id;
      const profile = await EssService.getMyProfile(userId);
      res.status(200).json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }

  public static async updateMyProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user!.id;
      const profile = await EssService.updateMyProfile(userId, req.body);
      res.status(200).json({ success: true, message: 'Profile updated successfully', data: profile });
    } catch (error) {
      next(error);
    }
  }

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

  public static async getTodayAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const data = await EssService.getTodayAttendance(userId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public static async punchAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.id;
      const result = await EssService.punchAttendance(userId);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async scanAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AttendanceQrService.scan(req.user!.id, req.body);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
