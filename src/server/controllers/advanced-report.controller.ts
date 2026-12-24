import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import * as xlsx from 'xlsx';

export class AdvancedReportController {
  // Get all report templates for the company
  public static async getTemplates(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const userId = req.user!.id;

      const templates = await prisma.reportTemplate.findMany({
        where: {
          companyId,
          OR: [
            { isPublic: true },
            { createdBy: userId }
          ]
        },
        include: {
          user: {
            select: { email: true }
          },
          schedules: true
        },
        orderBy: { createdAt: 'desc' }
      });

      res.json({ success: true, data: templates });
    } catch (error) {
      next(error);
    }
  }

  // Create a new report template
  public static async createTemplate(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const userId = req.user!.id;
      const { name, description, module, configuration, isPublic } = req.body;

      const template = await prisma.reportTemplate.create({
        data: {
          companyId,
          name,
          description,
          module,
          configuration,
          isPublic: isPublic || false,
          createdBy: userId
        }
      });

      res.status(201).json({ success: true, data: template });
    } catch (error) {
      next(error);
    }
  }

  // Update a report template
  public static async updateTemplate(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const companyId = req.user!.companyId;
      const userId = req.user!.id;

      const existingTemplate = await prisma.reportTemplate.findFirst({
        where: { id, companyId }
      });

      if (!existingTemplate) {
        return res.status(404).json({ success: false, message: 'Report template not found' });
      }

      if (existingTemplate.createdBy !== userId) {
        return res.status(403).json({ success: false, message: 'You can only update your own templates' });
      }

      const updatedTemplate = await prisma.reportTemplate.update({
        where: { id },
        data: req.body
      });

      res.json({ success: true, data: updatedTemplate });
    } catch (error) {
      next(error);
    }
  }

  // Delete a report template
  public static async deleteTemplate(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const companyId = req.user!.companyId;
      const userId = req.user!.id;

      const existingTemplate = await prisma.reportTemplate.findFirst({
        where: { id, companyId }
      });

      if (!existingTemplate) {
        return res.status(404).json({ success: false, message: 'Report template not found' });
      }

      if (existingTemplate.createdBy !== userId) {
        return res.status(403).json({ success: false, message: 'You can only delete your own templates' });
      }

      await prisma.reportTemplate.delete({
        where: { id }
      });

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  // Dynamic Data Generator based on Template Configuration
  public static async generateData(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { module, filters = {}, page = 1, limit = 50 } = req.body;
      
      const skip = (page - 1) * limit;
      let data: any[] = [];
      let total = 0;
      
      // Basic dynamic generation implementation
      switch (module) {
        case 'EMPLOYEES':
          total = await prisma.employee.count({ where: { companyId, ...filters } });
          data = await prisma.employee.findMany({
            where: { companyId, ...filters },
            skip,
            take: limit
          });
          break;
        case 'ATTENDANCE':
          total = await prisma.attendanceRecord.count({ where: { employee: { companyId }, ...filters } });
          data = await prisma.attendanceRecord.findMany({
            where: { employee: { companyId }, ...filters },
            include: {
              employee: { select: { empCode: true, firstName: true, lastName: true, department: true } }
            },
            skip,
            take: limit
          });
          // Flatten
          data = data.map(record => ({
            ...record,
            empCode: record.employee?.empCode,
            employeeName: record.employee ? `${record.employee.firstName} ${record.employee.lastName}` : '',
            department: record.employee?.department,
            employee: undefined
          }));
          break;
        default:
          return res.status(400).json({ success: false, message: 'Unsupported module type' });
      }

      res.json({ success: true, data, meta: { total, page, limit } });
    } catch (error) {
      next(error);
    }
  }

  // Export Data to Excel
  public static async exportData(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { module, filters, columns } = req.body;
      
      let data: any[] = [];
      
      // Fetch logic similar to generateData
      switch (module) {
        case 'EMPLOYEES':
          data = await prisma.employee.findMany({ where: { companyId, ...filters } });
          break;
        case 'ATTENDANCE':
          data = await prisma.attendanceRecord.findMany({
            where: { employee: { companyId }, ...filters },
            include: { employee: { select: { empCode: true, firstName: true, lastName: true } } }
          });
          data = data.map(record => ({
            ...record,
            empCode: record.employee?.empCode,
            employeeName: record.employee ? `${record.employee.firstName} ${record.employee.lastName}` : '',
            employee: undefined
          }));
          break;
        default:
          return res.status(400).json({ success: false, message: 'Unsupported module' });
      }

      // Format data based on selected columns if provided
      const finalData = columns ? data.map(row => {
        const filteredRow: any = {};
        columns.forEach((col: any) => {
          filteredRow[col.headerName] = row[col.field];
        });
        return filteredRow;
      }) : data;

      const worksheet = xlsx.utils.json_to_sheet(finalData);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, "Report");
      
      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      res.setHeader('Content-Disposition', `attachment; filename="${module}_Report.xlsx"`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    } catch (error) {
      next(error);
    }
  }

  // Create a schedule for a report
  public static async createSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const { templateId, cronExpression, emailRecipients, format } = req.body;
      const userId = req.user!.id;

      const schedule = await prisma.reportSchedule.create({
        data: {
          templateId,
          userId,
          cronExpression,
          emailRecipients,
          format: format || 'EXCEL'
        }
      });

      res.status(201).json({ success: true, data: schedule });
    } catch (error) {
      next(error);
    }
  }
}
