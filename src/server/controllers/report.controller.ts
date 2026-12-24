import { Request, Response, NextFunction } from 'express';
import { ReportService } from '../services/report.service';

export class ReportController {
  public static async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const data = await ReportService.getSummary(companyId);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public static async getHeadcount(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { department, status } = req.query;
      const data = await ReportService.getHeadcountReport(companyId, {
        department: department as string,
        status: status as string,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public static async getLeaves(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { startDate, endDate, leaveType, status, department } = req.query;
      const data = await ReportService.getLeaveReport(companyId, {
        startDate: startDate as string,
        endDate: endDate as string,
        leaveType: leaveType as string,
        status: status as string,
        department: department as string,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public static async getAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { startDate, endDate, department, employeeId } = req.query;
      const data = await ReportService.getAttendanceReport(companyId, {
        startDate: startDate as string,
        endDate: endDate as string,
        department: department as string,
        employeeId: employeeId as string,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public static async getSalary(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { month, year, department } = req.query;
      const data = await ReportService.getSalaryReport(companyId, {
        month: month ? parseInt(month as string, 10) : undefined,
        year: year ? parseInt(year as string, 10) : undefined,
        department: department as string,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public static async getEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { department, status, nationality, search } = req.query;
      const data = await ReportService.getEmployeeReport(companyId, {
        department: department as string,
        status: status as string,
        nationality: nationality as string,
        search: search as string,
      });
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
