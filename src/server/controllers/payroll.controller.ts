import { Request, Response, NextFunction } from 'express';
import { WpsService } from '../services/wps.service';
import { PayrollStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/error.middleware';

export class PayrollController {
  public static async getMonthlyPayrolls(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      let month = new Date().getMonth() + 1;
      let year = new Date().getFullYear();
      
      if (req.query.month) {
        const monthStr = String(req.query.month);
        if (monthStr.includes('-')) {
          const parts = monthStr.split('-');
          year = Number(parts[0]);
          month = Number(parts[1]);
        } else {
          month = Number(monthStr);
        }
      }
      if (req.query.year) {
        year = Number(req.query.year);
      }
      
      const payrolls = await WpsService.getLiveMonthlyPayroll(companyId, month, year);
      res.status(200).json({ success: true, data: payrolls });
    } catch (error) {
      next(error);
    }
  }

  public static async lockPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      let m = new Date().getMonth() + 1;
      let y = new Date().getFullYear();
      
      if (req.body.month) {
        const monthStr = String(req.body.month);
        if (monthStr.includes('-')) {
          const parts = monthStr.split('-');
          y = Number(parts[0]);
          m = Number(parts[1]);
        } else {
          m = Number(monthStr);
        }
      }
      if (req.body.year) {
        y = Number(req.body.year);
      }

      const payroll = await WpsService.lockPayroll(companyId, m, y);
      res.status(201).json({ success: true, data: payroll });
    } catch (error) {
      next(error);
    }
  }

  public static async unlockPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      let m = new Date().getMonth() + 1;
      let y = new Date().getFullYear();
      
      if (req.body.month) {
        const monthStr = String(req.body.month);
        if (monthStr.includes('-')) {
          const parts = monthStr.split('-');
          y = Number(parts[0]);
          m = Number(parts[1]);
        } else {
          m = Number(monthStr);
        }
      }
      if (req.body.year) {
        y = Number(req.body.year);
      }

      const result = await WpsService.unlockPayroll(companyId, m, y);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  public static async getPayrollById(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const payroll = await WpsService.getPayrollById(companyId, req.params.id);
      res.status(200).json({ success: true, data: payroll });
    } catch (error) {
      next(error);
    }
  }

  public static async downloadSif(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { sifContent, fileName } = await WpsService.generateSifFile(companyId, req.params.id);
      
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
      res.send(sifContent);
    } catch (error) {
      next(error);
    }
  }

  public static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const status = req.body.status as PayrollStatus;
      const payroll = await WpsService.updatePayrollStatus(companyId, req.params.id, status);
      res.status(200).json({ success: true, data: payroll });
    } catch (error) {
      next(error);
    }
  }

  public static async generateSif(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { month } = req.body;
      if (!month) {
        throw new AppError('Month parameter (YYYY-MM) is required', 400);
      }
      const [yearStr, monthStr] = month.split('-');
      const y = parseInt(yearStr, 10);
      const m = parseInt(monthStr, 10);

      let batch = await prisma.payrollBatch.findFirst({
        where: { companyId, month: m, year: y }
      });

      if (!batch) {
        batch = await WpsService.lockPayroll(companyId, m, y);
      }

      const { sifContent, fileName } = await WpsService.generateSifFile(companyId, batch.id);

      res.status(200).json({
        success: true,
        data: { sifContent, fileName, batchId: batch.id }
      });
    } catch (error) {
      next(error);
    }
  }
}
