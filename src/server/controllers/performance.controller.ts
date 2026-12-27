import { Request, Response, NextFunction } from 'express';
import { PerformanceService } from '../services/performance.service';

export class PerformanceController {
  // Disciplinary Actions
  public static async createDisciplinaryAction(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const action = await PerformanceService.createDisciplinaryAction(companyId, req.body);
      res.status(201).json({ success: true, data: action });
    } catch (error) {
      next(error);
    }
  }

  public static async getDisciplinaryActions(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const actions = await PerformanceService.getDisciplinaryActions(companyId);
      res.status(200).json({ success: true, data: actions });
    } catch (error) {
      next(error);
    }
  }

  public  static async updateDisciplinaryStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const action = await PerformanceService.updateDisciplinaryStatus(req.user!.companyId, id, status);
      res.json({ success: true, data: action });
    } catch (error) {
      next(error);
    }
  }

  static async updateDisciplinaryAction(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const action = await PerformanceService.updateDisciplinaryAction(req.user!.companyId, id, req.body);
      res.json({ success: true, data: action });
    } catch (error) {
      next(error);
    }
  }

  static async deleteDisciplinaryAction(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await PerformanceService.deleteDisciplinaryAction(req.user!.companyId, id);
      res.json({ success: true, message: 'Disciplinary action deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Templates
  public static async createTemplate(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const template = await PerformanceService.createTemplate(companyId, req.body);
      res.status(201).json({ success: true, data: template });
    } catch (error) {
      next(error);
    }
  }

  public static async getTemplates(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const templates = await PerformanceService.getTemplates(companyId);
      res.status(200).json({ success: true, data: templates });
    } catch (error) {
      next(error);
    }
  }

  // Performance Appraisals
  public static async createAppraisal(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const reviewerId = req.user!.id;
      const appraisal = await PerformanceService.createAppraisal(companyId, reviewerId, req.body);
      res.status(201).json({ success: true, data: appraisal });
    } catch (error) {
      next(error);
    }
  }

  public static async submitSelfEvaluation(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const { selfEvaluation } = req.body;
      const appraisal = await PerformanceService.submitSelfEvaluation(companyId, id, selfEvaluation, req.user!);
      res.json({ success: true, data: appraisal });
    } catch (error) {
      next(error);
    }
  }

  public static async submitManagerEvaluation(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const { managerEvaluation, rating, comments } = req.body;
      const appraisal = await PerformanceService.submitManagerEvaluation(companyId, id, managerEvaluation, rating, comments);
      res.json({ success: true, data: appraisal });
    } catch (error) {
      next(error);
    }
  }

  public  static async getAppraisals(req: Request, res: Response, next: NextFunction) {
    try {
      const appraisals = await PerformanceService.getAppraisals(req.user!.companyId, req.user!);
      res.json({ success: true, data: appraisals });
    } catch (error) {
      next(error);
    }
  }



  static async deleteAppraisal(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await PerformanceService.deleteAppraisal(req.user!.companyId, id);
      res.json({ success: true, message: 'Appraisal deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
