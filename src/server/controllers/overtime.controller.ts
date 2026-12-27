import { Request, Response, NextFunction } from 'express';
import { OvertimeService } from '../services/overtime.service';

export class OvertimeController {
  public static async getOvertimes(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const records = await OvertimeService.getOvertimes(companyId, req.query);
      res.status(200).json({ success: true, data: records });
    } catch (error) {
      next(error);
    }
  }

  public static async logOvertime(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await OvertimeService.logOvertime(companyId, req.body, req.user!);
      res.status(201).json({ success: true, data: result, message: 'Overtime request submitted successfully' });
    } catch (error) {
      next(error);
    }
  }

  public static async logBulkOvertime(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await OvertimeService.logBulkOvertime(companyId, req.body.entries, req.user!);
      res.status(201).json({
        success: true,
        data: result,
        message: `${result.length} overtime record(s) submitted successfully`
      });
    } catch (error) {
      next(error);
    }
  }
  public static async updateOvertime(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await OvertimeService.updateOvertime(companyId, req.params.id, req.body, req.user!);
      res.status(200).json({ success: true, data: result, message: 'Overtime record updated successfully' });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteOvertime(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await OvertimeService.deleteOvertime(companyId, req.params.id, req.user!);
      res.status(200).json({ success: true, message: result.message });
    } catch (error) {
      next(error);
    }
  }
}
