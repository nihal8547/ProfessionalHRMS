import { prisma } from '../lib/prisma';
import nodemailer from 'nodemailer';
import { PrismaClient } from '@prisma/client';



export class EmailService {
  private static async getTransporter(companyId: string) {
    const settings = await prisma.emailSetting.findUnique({
      where: { companyId },
    });

    if (!settings) {
      throw new Error('Email settings not configured for this company.');
    }

    return {
      transporter: nodemailer.createTransport({
        host: settings.smtpHost,
        port: settings.smtpPort,
        secure: settings.smtpSecure,
        auth: {
          user: settings.smtpUser,
          pass: settings.smtpPass,
        },
      }),
      fromInfo: `"${settings.fromName}" <${settings.fromEmail}>`
    };
  }

  static async sendEmail(companyId: string, to: string, subject: string, html: string, attachments?: any[]) {
    try {
      const { transporter, fromInfo } = await this.getTransporter(companyId);

      const info = await transporter.sendMail({
        from: fromInfo,
        to,
        subject,
        html,
        attachments,
      });

      console.log(`Email sent: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (error: any) {
      console.error('Email sending failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  static async sendAlertNotification(companyId: string, to: string, title: string, message: string) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 10px;">${title}</h2>
        <p style="color: #334155; font-size: 16px; line-height: 1.5;">${message}</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
          <p>This is an automated alert from HRMS Qatar.</p>
        </div>
      </div>
    `;

    return this.sendEmail(companyId, to, `Alert: ${title}`, html);
  }
}
