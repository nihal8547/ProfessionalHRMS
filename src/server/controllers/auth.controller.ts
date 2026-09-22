import { prisma } from '../lib/prisma';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from '../middlewares/error.middleware';



const generateTokens = (user: { id: string; roleId: string | null; companyId: string }) => {
  const accessToken = jwt.sign(user, env.JWT_ACCESS_SECRET, { expiresIn: '2h' });
  const refreshToken = jwt.sign({ id: user.id }, env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

const formatPermissions = (rolePermissions: any[]) => {
  const perms: Record<string, string[]> = {};
  if (!rolePermissions) return perms;
  for (const rp of rolePermissions) {
    if (!perms[rp.module]) perms[rp.module] = [];
    perms[rp.module].push(rp.action);
  }
  return perms;
};

export class AuthController {
  public static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ 
        where: { email },
        include: { role: { include: { permissions: true } } }
      });
      if (!user) {
        throw new AppError('Invalid email or password', 401);
      }

      if ((user as any).isActive === false) {
        throw new AppError('Your account has been deactivated. Please contact HR.', 403);
      }

      // Secure password verification with automatic migration for legacy unhashed accounts
      let isValid = await bcrypt.compare(password, user.password).catch(() => false);
      if (!isValid && password === user.password) {
        const upgradedHash = await bcrypt.hash(password, 10);
        await prisma.user.update({ where: { id: user.id }, data: { password: upgradedHash } });
        isValid = true;
      }
      
      if (!isValid) {
        throw new AppError('Invalid email or password', 401);
      }

      const { accessToken, refreshToken } = generateTokens({
        id: user.id,
        roleId: user.roleId,
        companyId: user.companyId
      });

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      res.status(200).json({
        success: true,
        message: 'Logged in successfully',
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          roleId: user.roleId,
          companyId: user.companyId,
          role: user.role?.name || 'EMPLOYEE',
          permissions: formatPermissions(user.role?.permissions || [])
        }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        throw new AppError('Refresh token missing', 401);
      }

      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { id: string };
      const user = await prisma.user.findUnique({ 
        where: { id: decoded.id },
        include: { role: { include: { permissions: true } } }
      });

      if (!user) {
        throw new AppError('User not found', 401);
      }

      if ((user as any).isActive === false) {
        throw new AppError('Your account has been deactivated. Please contact HR.', 403);
      }

      const { accessToken, refreshToken: newRefreshToken } = generateTokens({
        id: user.id,
        roleId: user.roleId,
        companyId: user.companyId
      });

      res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.status(200).json({
        success: true,
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          roleId: user.roleId,
          companyId: user.companyId,
          role: user.role?.name || 'EMPLOYEE',
          permissions: formatPermissions(user.role?.permissions || [])
        }
      });
    } catch (error) {
      next(new AppError('Invalid refresh token', 401));
    }
  }

  public static async logout(req: Request, res: Response, next: NextFunction) {
    res.clearCookie('refreshToken');
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  }

  public static async me(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError('Unauthorized', 401);

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { 
          id: true, 
          email: true, 
          roleId: true, 
          companyId: true, 
          employee: true,
          role: { include: { permissions: true } }
        }
      });

      if (!user) throw new AppError('User not found', 404);

      const responseData = {
        ...user,
        role: user.role?.name || 'EMPLOYEE',
        permissions: formatPermissions(user.role?.permissions || [])
      };

      res.status(200).json({ success: true, data: responseData });
    } catch (error) {
      next(error);
    }
  }
}
