import { Request, Response, NextFunction } from 'express';
import { CompanyService } from '../services/company.service';

export class CompanyController {
  public static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const settings = await CompanyService.getSettings(companyId);
      res.status(200).json({ success: true, data: settings });
    } catch (error) {
      next(error);
    }
  }

  public static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const data = req.body;
      const settings = await CompanyService.updateSettings(companyId, data);
      res.status(200).json({ success: true, data: settings });
    } catch (error) {
      next(error);
    }
  }

  public static async getDocuments(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const documents = await CompanyService.getDocuments(companyId);
      res.status(200).json({ success: true, data: documents });
    } catch (error) {
      next(error);
    }
  }

  public static async uploadDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const data = req.body;
      const document = await CompanyService.uploadDocument(companyId, data);
      res.status(201).json({ success: true, data: document });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      await CompanyService.deleteDocument(companyId, id);
      res.status(200).json({ success: true, message: 'Document deleted' });
    } catch (error) {
      next(error);
    }
  }
}
