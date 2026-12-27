import { prisma } from '../lib/prisma';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './error.middleware';
import { canApprove, isPlainStaff } from '../lib/access';



// Extend Express Request interface to include user info
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        roleId: string | null;
        role?: string;
        companyId: string;
        isSuperAdmin?: boolean;
      };
    }
  }
}

/** Token times are whole seconds, so the password time is cut to a whole second too. */
export const isOlderThanPassword = (iat: number | undefined, passwordChangedAt: Date | null) =>
  Boolean(passwordChangedAt && (iat || 0) < Math.floor(passwordChangedAt.getTime() / 1000));

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Unauthorized', 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AppError('Unauthorized', 401);
    }

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as { 
      id: string; 
      roleId?: string; 
      role?: string; 
      companyId: string;
      isSuperAdmin?: boolean;
      iat?: number;
    };
    
    if (!decoded.companyId) {
      throw new AppError('Unauthorized: Missing tenant context', 401);
    }

    const isSuperAdmin = decoded.isSuperAdmin || decoded.role === 'SUPER_ADMIN' || decoded.companyId === 'PLATFORM_SUPER_ADMIN';
    let effectiveCompanyId = decoded.companyId;

    // Platform Super Admin / Developer can optionally scope into a specific company via header or query param
    if (isSuperAdmin) {
      const switchedCompanyId = (req.headers['x-company-id'] as string) || (req.query.companyId as string);
      if (switchedCompanyId && switchedCompanyId !== 'ALL' && switchedCompanyId !== 'PLATFORM_SUPER_ADMIN') {
        effectiveCompanyId = switchedCompanyId;
      }
    }

    req.user = {
      id: decoded.id,
      roleId: decoded.roleId || null,
      role: decoded.role,
      companyId: effectiveCompanyId,
      isSuperAdmin
    };

    // A login that HR switched off, deleted, or that has a newer password stops at once,
    // not when its token runs out. The company and role are read fresh for the same reason.
    if (!isSuperAdmin) {
      const login = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: { isActive: true, companyId: true, roleId: true, passwordChangedAt: true }
      });
      if (!login?.isActive || login.companyId !== decoded.companyId || isOlderThanPassword(decoded.iat, login.passwordChangedAt)) {
        throw new AppError('Unauthorized', 401);
      }
      req.user.roleId = login.roleId;
    }

    // If company is SUSPENDED, block all requests except fetching subscription status
    if (!req.user.isSuperAdmin && req.user.companyId !== 'PLATFORM_SUPER_ADMIN') {
      const isCheckingSubscription = req.originalUrl?.includes('/saas/subscription') || req.originalUrl?.includes('/saas/plans');
      if (!isCheckingSubscription) {
        const sub = await prisma.subscription.findUnique({
          where: { companyId: req.user.companyId },
          select: { status: true }
        });
        if (sub && (sub.status as string) === 'SUSPENDED') {
          return res.status(403).json({
            success: false,
            code: 'WORKSPACE_SUSPENDED',
            message: 'This corporate workspace has been suspended by the platform administrator. Please contact info@webbea.qa or +974 30954643 to reactivate your access.'
          });
        }
      }
    }

    next();
  } catch (error) {
    next(new AppError('Unauthorized or invalid token', 401));
  }
};

export const requireSuperAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || (!req.user.isSuperAdmin && req.user.role !== 'SUPER_ADMIN' && req.user.companyId !== 'PLATFORM_SUPER_ADMIN')) {
    return next(new AppError('Forbidden: Requires Platform Super Admin privileges', 403));
  }
  next();
};

/** For management pages: any role the company set up, but not the default Employee role. */
export const requireRoles = (_roles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.user?.isSuperAdmin) return next();
      if (!req.user || await isPlainStaff(req.user)) {
        return next(new AppError('Forbidden: Insufficient privileges', 403));
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};

/** For the approvals list: Super Admin, or a role with write or approve on Approvals. */
export const requireApprover = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    if (req.user && await canApprove(req.user)) return next();
    next(new AppError('Forbidden: Missing write permission for approvals', 403));
  } catch (error) {
    next(error);
  }
};

export const requirePermission = (moduleName: string, action: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return next(new AppError('Unauthorized', 401));
      }

      // Super Admin bypasses all tenant permissions
      if (req.user.isSuperAdmin || req.user.companyId === 'PLATFORM_SUPER_ADMIN') {
        return next();
      }

      // If the JWT token is stale and doesn't have a roleId, fetch it fresh from the DB!
      if (!req.user.roleId) {
        const freshUser = await prisma.user.findUnique({ where: { id: req.user.id }});
        if (freshUser && freshUser.roleId) {
          req.user.roleId = freshUser.roleId;
        } else {
          return next(new AppError('Forbidden: No role assigned', 403));
        }
      }

      const role = await prisma.role.findUnique({
        where: { id: req.user.roleId },
        include: { permissions: true }
      });

      if (!role) {
        return next(new AppError('Forbidden: Role not found', 403));
      }

      // Super Admin bypasses all permission checks
      if (role.isSystem && role.name === 'Super Admin') {
        return next();
      }

      const hasPermission = role.permissions.some(
        p => p.module === moduleName && p.action === action
      );

      if (!hasPermission) {
        return next(new AppError(`Forbidden: Missing ${action} permission for ${moduleName}`, 403));
      }

      next();
    } catch (error) {
      console.error(error);
      next(new AppError('Error checking permissions', 500));
    }
  };
};
