import { prisma } from '../lib/prisma';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from '../middlewares/error.middleware';
import { isOlderThanPassword } from '../middlewares/auth.middleware';
import { EmailService } from '../services/email.service';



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
      const cleanEmail = email ? email.toLowerCase().trim() : '';

      // 1. Check if this is a Platform Super Admin
      const superAdmin = await prisma.superAdmin.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } }
      });

      if (superAdmin && superAdmin.isActive) {
        const isValid = await bcrypt.compare(password, superAdmin.password);
        if (isValid) {
          const accessToken = jwt.sign(
            { id: superAdmin.id, role: 'SUPER_ADMIN', companyId: 'PLATFORM_SUPER_ADMIN', isSuperAdmin: true },
            env.JWT_ACCESS_SECRET,
            { expiresIn: '8h' }
          );
          const refreshToken = jwt.sign({ id: superAdmin.id }, env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
          res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 7 * 24 * 60 * 60 * 1000
          });
          return res.status(200).json({
            success: true,
            message: 'Super Admin authenticated successfully',
            accessToken,
            user: {
              id: superAdmin.id,
              email: superAdmin.email,
              name: superAdmin.name,
              role: 'SUPER_ADMIN',
              isSuperAdmin: true,
              companyId: 'PLATFORM_SUPER_ADMIN',
              permissions: { '*': ['*'] }
            }
          });
        }
      }

      const user = await prisma.user.findFirst({ 
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
        include: {
          role: { include: { permissions: true } },
          company: { select: { id: true, nameEn: true, nameAr: true, logoUrl: true, crNumber: true } }
        }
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

      // Check if the tenant workspace has been suspended by SaaS Super Admin
      const companySub = await prisma.subscription.findUnique({
        where: { companyId: user.companyId },
        select: { status: true }
      });

      if (companySub && (companySub.status as string) === 'SUSPENDED') {
        throw new AppError('This corporate workspace has been suspended by the platform administrator. Please contact Webbea Support at info@webbea.qa or +974 30954643.', 403);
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
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      const isMobileClient = req.headers['x-client-type'] === 'mobile';

      res.status(200).json({
        success: true,
        message: 'Logged in successfully',
        accessToken,
        ...(isMobileClient ? { refreshToken } : {}),
        user: {
          id: user.id,
          email: user.email,
          roleId: user.roleId,
          companyId: user.companyId,
          role: user.role?.name || 'EMPLOYEE',
          permissions: formatPermissions(user.role?.permissions || []),
          company: user.company || null
        }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const isMobileClient = req.headers['x-client-type'] === 'mobile';
      const refreshToken = req.cookies.refreshToken || req.body?.refreshToken;
      if (!refreshToken) {
        throw new AppError('Refresh token missing', 401);
      }

      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { id: string; iat?: number };
      let user = await prisma.user.findUnique({ 
        where: { id: decoded.id },
        include: {
          role: { include: { permissions: true } },
          company: { select: { id: true, nameEn: true, nameAr: true, logoUrl: true, crNumber: true } }
        }
      });

      if (!user) {
        const superAdmin = await prisma.superAdmin.findUnique({ where: { id: decoded.id } });
        if (superAdmin && superAdmin.isActive) {
          const accessToken = jwt.sign(
            { id: superAdmin.id, role: 'SUPER_ADMIN', companyId: 'PLATFORM_SUPER_ADMIN', isSuperAdmin: true },
            env.JWT_ACCESS_SECRET,
            { expiresIn: '8h' }
          );
          const newRefreshToken = jwt.sign({ id: superAdmin.id }, env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
          res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 7 * 24 * 60 * 60 * 1000
          });
          return res.status(200).json({
            success: true,
            accessToken,
            ...(isMobileClient ? { refreshToken: newRefreshToken } : {}),
            user: {
              id: superAdmin.id,
              email: superAdmin.email,
              name: superAdmin.name,
              role: 'SUPER_ADMIN',
              isSuperAdmin: true,
              companyId: 'PLATFORM_SUPER_ADMIN',
              permissions: { '*': ['*'] }
            }
          });
        }
        throw new AppError('User not found', 401);
      }

      if ((user as any).isActive === false) {
        throw new AppError('Your account has been deactivated. Please contact HR.', 403);
      }

      if (isOlderThanPassword(decoded.iat, user.passwordChangedAt)) {
        throw new AppError('Your password was changed. Please sign in again.', 401);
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
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.status(200).json({
        success: true,
        accessToken,
        ...(isMobileClient ? { refreshToken: newRefreshToken } : {}),
        user: {
          id: user.id,
          email: user.email,
          roleId: user.roleId,
          companyId: user.companyId,
          role: user.role?.name || 'EMPLOYEE',
          permissions: formatPermissions(user.role?.permissions || []),
          company: user.company || null
        }
      });
    } catch (error) {
      next(new AppError('Invalid refresh token', 401));
    }
  }

  public static async logout(req: Request, res: Response, next: NextFunction) {
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    });
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  }

  public static async me(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError('Unauthorized', 401);

      if ((req.user as any).isSuperAdmin || req.user.companyId === 'PLATFORM_SUPER_ADMIN') {
        const superAdmin = await prisma.superAdmin.findUnique({ where: { id: req.user.id } });
        if (superAdmin) {
          return res.status(200).json({
            success: true,
            data: {
              id: superAdmin.id,
              email: superAdmin.email,
              name: superAdmin.name,
              role: 'SUPER_ADMIN',
              isSuperAdmin: true,
              companyId: 'PLATFORM_SUPER_ADMIN',
              permissions: { '*': ['*'] }
            }
          });
        }
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { 
          id: true, 
          email: true, 
          name: true,
          roleId: true, 
          companyId: true, 
          profileImageUrl: true,
          employee: {
            select: {
              id: true,
              empCode: true,
              firstName: true,
              lastName: true,
              designation: true,
              department: true,
              qidNumber: true,
              phone: true,
              joinDate: true,
              profileImageUrl: true,
              employeeCategory: true,
            }
          },
          company: {
            select: {
              id: true,
              nameEn: true,
              nameAr: true,
              crNumber: true,
              crExpiry: true,
              establishmentCard: true,
              establishmentExpiry: true,
              molId: true,
              bankName: true,
              bankIban: true,
              documentHeader: true,
              logoUrl: true,
            }
          },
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

  public static async updateProfileImage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError('Unauthorized', 401);
      const { profileImageUrl } = req.body;
      if (!profileImageUrl) {
        throw new AppError('Profile image is required', 400);
      }

      // Update User record
      await prisma.user.updateMany({
        where: { id: req.user.id },
        data: { profileImageUrl }
      });

      // Update linked Employee record if present
      await prisma.employee.updateMany({
        where: { userId: req.user.id },
        data: { profileImageUrl }
      });

      res.status(200).json({
        success: true,
        message: 'Profile image updated successfully',
        data: { profileImageUrl }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;
      if (!email) {
        throw new AppError('Email address is required', 400);
      }
      const cleanEmail = email.toLowerCase().trim();

      // Look up in User table or SuperAdmin table
      const user = await prisma.user.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
        include: { company: true }
      });

      const superAdmin = !user ? await prisma.superAdmin.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } }
      }) : null;

      if (!user && !superAdmin) {
        // For security, return friendly success message
        return res.status(200).json({
          success: true,
          message: 'If this email is registered in Alfa HRMS, password reset instructions have been generated.'
        });
      }

      const targetId = user ? user.id : superAdmin!.id;
      const targetPasswordHash = user ? user.password : superAdmin!.password;
      const targetName = user ? (user.name || user.email) : superAdmin!.name;
      const isSuper = !user;

      // Secure single-use token tied to current password hash
      const resetSecret = env.JWT_ACCESS_SECRET + '_' + targetPasswordHash;
      const resetToken = jwt.sign(
        { id: targetId, email: cleanEmail, isSuper },
        resetSecret,
        { expiresIn: '1h' }
      );

      const forwardedProto = req.headers['x-forwarded-proto'] || 'https';
      const host = req.headers['x-forwarded-host'] || req.get('host') || 'hrms.webbea.qa';
      const origin = `${forwardedProto}://${host}`;
      const resetLink = `${origin}/reset-password?token=${resetToken}&email=${encodeURIComponent(cleanEmail)}`;

      let emailSent = false;
      let emailError: string | null = null;
      if (user && user.companyId) {
        try {
          const emailSubject = 'Password Reset Request - Alfa HRMS';
          const emailHtml = `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
              <div style="margin-bottom: 20px; text-align: center;">
                <h2 style="color: #1e293b; margin: 0; font-size: 22px;">Alfa HRMS</h2>
                <p style="color: #64748b; font-size: 13px; margin-top: 4px;">Qatar Corporate Human Resources & Payroll ERP</p>
              </div>
              <div style="padding: 20px 0; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9;">
                <p style="color: #334155; font-size: 15px; margin: 0 0 16px;">Hello <strong>${targetName}</strong>,</p>
                <p style="color: #334155; font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
                  We received a request to reset your password for your Alfa HRMS account. Click the button below to choose a new password:
                </p>
                <div style="text-align: center; margin: 28px 0;">
                  <a href="${resetLink}" style="background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 28px; font-size: 14px; font-weight: 600; border-radius: 8px; display: inline-block;">
                    Reset Password
                  </a>
                </div>
                <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin: 20px 0 0;">
                  This link will expire in <strong>1 hour</strong>. If you did not request a password reset, you can safely ignore this email; your password will remain unchanged.
                </p>
                <p style="color: #94a3b8; font-size: 11px; word-break: break-all; margin-top: 16px;">
                  If the button above does not work, copy and paste this link into your browser:<br />
                  <a href="${resetLink}" style="color: #2563eb;">${resetLink}</a>
                </p>
              </div>
              <div style="margin-top: 20px; text-align: center; font-size: 11px; color: #94a3b8;">
                State of Qatar • Protected by Enterprise Grade Security
              </div>
            </div>
          `;
          const result = await EmailService.sendEmail(user.companyId, cleanEmail, emailSubject, emailHtml);
          if (result && result.success) {
            emailSent = true;
          } else {
            emailError = result?.error || 'Email could not be delivered';
          }
        } catch (e: any) {
          emailError = e.message;
        }
      }

      console.log(`[ForgotPassword] Reset link for ${cleanEmail}: ${resetLink}`);

      return res.status(200).json({
        success: true,
        message: emailSent 
          ? 'Password reset instructions have been emailed to your address.' 
          : 'Password reset link has been prepared.',
        data: {
          emailSent,
          email: cleanEmail,
          resetToken,
          resetUrl: resetLink,
          smtpConfigured: emailSent
        }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, token, newPassword } = req.body;
      if (!email || !token || !newPassword) {
        throw new AppError('Email, token, and new password are required', 400);
      }

      if (newPassword.length < 6) {
        throw new AppError('Password must be at least 6 characters long', 400);
      }

      const cleanEmail = email.toLowerCase().trim();

      const user = await prisma.user.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } }
      });
      const superAdmin = !user ? await prisma.superAdmin.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } }
      }) : null;

      if (!user && !superAdmin) {
        throw new AppError('Invalid or expired reset token', 400);
      }

      const currentHash = user ? user.password : superAdmin!.password;
      const resetSecret = env.JWT_ACCESS_SECRET + '_' + currentHash;

      let decoded: any;
      try {
        decoded = jwt.verify(token, resetSecret);
      } catch (err: any) {
        throw new AppError('Invalid or expired password reset link. Please request a new one.', 400);
      }

      if (decoded.email !== cleanEmail) {
        throw new AppError('Invalid reset token credentials', 400);
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);

      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { password: hashedPassword, passwordChangedAt: new Date() }
        });
      } else if (superAdmin) {
        await prisma.superAdmin.update({
          where: { id: superAdmin.id },
          data: { password: hashedPassword }
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Your password has been successfully reset. You can now log in with your new password.'
      });
    } catch (error) {
      next(error);
    }
  }
}
