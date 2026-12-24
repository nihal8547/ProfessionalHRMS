import { Request, Response, NextFunction } from 'express';
import { SaasService } from '../services/saas.service';
import { AppError } from '../middlewares/error.middleware';

export class SaasController {
  public static async getPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await SaasService.getPlans();
      res.status(200).json({ success: true, data: plans });
    } catch (error) {
      next(error);
    }
  }

  public static async registerTenant(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SaasService.registerTenant(req.body);
      res.status(201).json({
        success: true,
        message: 'Workspace successfully provisioned! Your 14-day free trial is now active.',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId || 'PLATFORM_SUPER_ADMIN';
      const subscription = await SaasService.getSubscription(companyId);
      res.status(200).json({ success: true, data: subscription });
    } catch (error) {
      next(error);
    }
  }

  public static async getPlatformMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const metrics = await SaasService.getPlatformMetrics();
      res.status(200).json({ success: true, data: metrics });
    } catch (error) {
      next(error);
    }
  }

  public static async adminLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SaasService.adminLogin(req.body);
      res.status(200).json({
        success: true,
        message: 'Super Admin authenticated successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getPlatformTenants(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SaasService.getPlatformTenants(req.query as any);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  public static async updateTenantSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const updated = await SaasService.updateTenantSubscription(id, req.body);
      res.status(200).json({
        success: true,
        message: 'Tenant subscription updated successfully',
        data: updated
      });
    } catch (error) {
      next(error);
    }
  }

  public static async switchPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user?.companyId;
      if (!companyId || companyId === 'PLATFORM_SUPER_ADMIN') {
        throw new AppError('Tenant company workspace required for plan switching.', 400);
      }
      const { planCode, billingCycle } = req.body;
      const updated = await SaasService.updateTenantSubscription(companyId, {
        planCode,
        billingCycle,
        status: 'ACTIVE' as any
      });
      res.status(200).json({
        success: true,
        message: `Plan successfully updated to ${planCode}!`,
        data: updated
      });
    } catch (error) {
      next(error);
    }
  }
}
