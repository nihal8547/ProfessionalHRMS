import { Request, Response, NextFunction } from 'express';
import { OnboardingService } from '../services/onboarding.service';

export class OnboardingController {
  public static async createCandidate(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const candidate = await OnboardingService.createCandidate(companyId, req.body);
      res.status(201).json({ success: true, data: candidate });
    } catch (error) {
      next(error);
    }
  }

  public static async getCandidates(req: Request, res: Response, next: NextFunction) {
    try {
      const candidates = await OnboardingService.getCandidates(req.user!.companyId);
      res.json({ success: true, data: candidates });
    } catch (error) {
      next(error);
    }
  }

  static async getCandidateDetails(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const candidate = await OnboardingService.getCandidateDetails(req.user!.companyId, id);
      res.json({ success: true, data: candidate });
    } catch (error) {
      next(error);
    }
  }

  static async updateCandidate(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const candidate = await OnboardingService.updateCandidate(req.user!.companyId, id, req.body);
      res.json({ success: true, data: candidate });
    } catch (error) {
      next(error);
    }
  }

  static async deleteCandidate(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await OnboardingService.deleteCandidate(req.user!.companyId, id);
      res.json({ success: true, message: 'Candidate deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  public static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const { status } = req.body;
      const updated = await OnboardingService.updateStatus(companyId, id, status);
      res.status(200).json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }

  public static async updateChecklist(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { candidateId } = req.params;
      const updated = await OnboardingService.updateChecklist(companyId, candidateId, req.body);
      res.status(200).json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
}
