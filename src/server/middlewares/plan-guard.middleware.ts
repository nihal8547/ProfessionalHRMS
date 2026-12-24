import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from './error.middleware';
import { SubscriptionStatus } from '@prisma/client';

/**
 * Feature Gating Middleware (Plan Guard)
 * Restricts access to specific SaaS modules based on the tenant's active subscription tier.
 * For example: Starter plan users trying to access WPS or Biometric Devices will receive
 * an UPGRADE_REQUIRED 403 error with metadata to display an upgrade prompt in the UI.
 */
export const requirePlanModule = (moduleName: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      if (!user) {
        return next(new AppError('Unauthorized: Authentication required', 401));
      }

      // Platform Super Admins always bypass plan gating
      if (user.isSuperAdmin || user.companyId === 'PLATFORM_SUPER_ADMIN') {
        return next();
      }

      const subscription = await prisma.subscription.findUnique({
        where: { companyId: user.companyId },
        include: { plan: true }
      });

      // If no subscription is configured yet
      if (!subscription) {
        return res.status(403).json({
          success: false,
          code: 'UPGRADE_REQUIRED',
          message: `Your workspace requires an active subscription to access the ${moduleName} module.`,
          requiredModule: moduleName,
          currentPlan: 'NONE',
          upgradeUrl: '/settings/subscription'
        });
      }

      const now = new Date();
      const isExpired = subscription.currentPeriodEnd < now && subscription.status !== SubscriptionStatus.ACTIVE;

      if (subscription.status === SubscriptionStatus.EXPIRED || isExpired) {
        return res.status(403).json({
          success: false,
          code: 'SUBSCRIPTION_EXPIRED',
          message: 'Your 14-day free trial or active subscription has expired. Please upgrade or renew your plan to continue using this feature.',
          requiredModule: moduleName,
          currentPlan: subscription.plan.code,
          upgradeUrl: '/settings/subscription'
        });
      }

      const allowedModules = subscription.plan.allowedModules || [];

      // Check if the requested module is included in the company's plan
      if (!allowedModules.includes(moduleName)) {
        return res.status(403).json({
          success: false,
          code: 'UPGRADE_REQUIRED',
          message: `The ${moduleName} module is not included in your ${subscription.plan.nameEn} tier. Upgrade to Growth or Enterprise to unlock it.`,
          requiredModule: moduleName,
          currentPlan: subscription.plan.code,
          upgradeUrl: '/settings/subscription'
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
