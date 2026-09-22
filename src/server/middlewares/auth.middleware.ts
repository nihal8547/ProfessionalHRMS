import { prisma } from '../lib/prisma';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './error.middleware';
import { PrismaClient } from '@prisma/client';



// Extend Express Request interface to include user info
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        roleId: string | null;
        companyId: string;
      };
    }
  }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Unauthorized', 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AppError('Unauthorized', 401);
    }

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as { id: string; roleId?: string; role?: string; companyId: string };
    
    // Incase of legacy tokens using enum role vs new tokens using roleId
    req.user = {
      id: decoded.id,
      roleId: decoded.roleId || null,
      companyId: decoded.companyId
    };
    next();
  } catch (error) {
    next(new AppError('Unauthorized or invalid token', 401));
  }
};

// Deprecated: keeping for backwards compatibility until all routes are updated
export const requireRoles = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // If it's a new token, they won't have req.user.role anymore, so we bypass or fail.
    // Given the architecture transition, we should allow them through IF they have a roleId, 
    // but ideally we just replace all requireRoles calls.
    if (!req.user || !req.user.roleId) {
      return next(new AppError('Forbidden: Insufficient privileges', 403));
    }
    next();
  };
};

export const requirePermission = (moduleName: string, action: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return next(new AppError('Unauthorized', 401));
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
