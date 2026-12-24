import { Request, Response, NextFunction } from 'express';
import { EmployeeService } from '../services/employee.service';
import { EmployeeStatusService } from '../services/employee-status.service';

export class EmployeeController {
  public static async getEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const result = await EmployeeService.getEmployees(companyId, req.query);
      const statuses = await EmployeeStatusService.resolveLiveEmployeeStatuses(companyId, result.data.map(e => e.id));
      const enrichedData = result.data.map(e => ({
        ...e,
        liveStatus: statuses[e.id]
      }));

      res.status(200).json({ 
        success: true, 
        data: enrichedData,
        meta: result.meta
      });
    } catch (error) {
      next(error);
    }
  }

  public static async createEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const employee = await EmployeeService.createEmployee(companyId, req.body);
      res.status(201).json({ success: true, data: employee });
    } catch (error) {
      next(error);
    }
  }

  public static async publicRegisterEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const { companyId } = req.params;
      const employee = await EmployeeService.createEmployee(companyId, req.body);
      res.status(201).json({ success: true, data: employee });
    } catch (error) {
      next(error);
    }
  }

  public static async getEmployeeById(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const employee = await EmployeeService.getEmployeeById(companyId, req.params.id);
      
      if (!employee) {
        return res.status(404).json({ success: false, message: 'Employee not found' });
      }

      const statuses = await EmployeeStatusService.resolveLiveEmployeeStatuses(companyId, [employee.id]);
      
      res.status(200).json({ 
        success: true, 
        data: {
          ...employee,
          liveStatus: statuses[employee.id]
        } 
      });
    } catch (error) {
      next(error);
    }
  }

  public static async updateEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const employee = await EmployeeService.updateEmployee(companyId, req.params.id, req.body);
      res.status(200).json({ success: true, data: employee });
    } catch (error) {
      next(error);
    }
  }

  public static async addDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const document = await EmployeeService.addDocument(companyId, req.params.id, req.body);
      res.status(201).json({ success: true, data: document });
    } catch (error) {
      next(error);
    }
  }

  public static async getExpiringDocuments(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const days = req.query.days ? parseInt(req.query.days as string) : 30;
      const type = req.query.type as string | undefined; // 'QID' | 'PASSPORT' | 'COMPANY'

      const result = await EmployeeService.getExpiringDocuments(companyId, days, type);

      // Return a flat `documents` array so all consumers use the same path: res.data.data.documents
      res.status(200).json({ success: true, data: { documents: result } });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      await EmployeeService.deleteEmployee(companyId, req.params.id);
      res.status(200).json({ success: true, message: 'Employee deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
