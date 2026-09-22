import { prisma } from '../lib/prisma';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { EmailService } from '../services/email.service';



export class EmailSettingsController {
  public static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      let settings = await prisma.emailSetting.findUnique({
        where: { companyId }
      });

      if (!settings) {
        // Return defaults if none exist
        return res.status(200).json({
          success: true,
          data: {
            smtpHost: '',
            smtpPort: 587,
            smtpSecure: false,
            smtpUser: '',
            smtpPass: '',
            fromEmail: '',
            fromName: ''
          }
        });
      }

      // Hide password for security
      const safeSettings = { ...settings, smtpPass: settings.smtpPass ? '********' : '' };
      res.status(200).json({ success: true, data: safeSettings });
    } catch (error) {
      next(error);
    }
  }

  public static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, fromEmail, fromName } = req.body;

      const data: any = {
        smtpHost,
        smtpPort: Number(smtpPort),
        smtpSecure: Boolean(smtpSecure),
        smtpUser,
        fromEmail,
        fromName
      };

      // Only update password if a new one is provided (not the masked one)
      if (smtpPass && smtpPass !== '********') {
        data.smtpPass = smtpPass;
      }

      const updated = await prisma.emailSetting.upsert({
        where: { companyId },
        update: data,
        create: {
          ...data,
          companyId
        }
      });

      const safeSettings = { ...updated, smtpPass: updated.smtpPass ? '********' : '' };
      res.status(200).json({ success: true, data: safeSettings, message: 'Email settings saved successfully.' });
    } catch (error) {
      next(error);
    }
  }

  public static async testEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { to } = req.body;

      if (!to) {
        return res.status(400).json({ success: false, message: 'Test email address is required.' });
      }

      const result = await EmailService.sendEmail(
        companyId,
        to,
        'Test Email from HRMS',
        '<p>This is a test email to verify your SMTP configuration.</p>'
      );

      if (result.success) {
        res.status(200).json({ success: true, message: 'Test email sent successfully.' });
      } else {
        res.status(400).json({ success: false, message: result.error || 'Failed to send test email.' });
      }
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
}
