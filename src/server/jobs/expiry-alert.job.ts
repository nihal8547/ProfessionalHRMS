import { prisma } from '../lib/prisma';
import cron from 'node-cron';
import { PrismaClient, DocType, EmployeeStatus } from '@prisma/client';

import * as nodemailer from 'nodemailer';
import { addDays, startOfDay, endOfDay } from 'date-fns';



const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: parseInt(process.env.SMTP_PORT || '587'),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * Helper to get the exact start and end of a target date in the future
 */
const getTargetDateRange = (daysAhead: number) => {
  const targetDate = addDays(new Date(), daysAhead);
  return {
    gte: startOfDay(targetDate),
    lte: endOfDay(targetDate)
  };
};

export const runExpiryChecks = async () => {
  console.log('[Cron] Starting daily expiry checks...');
  
  const companies = await prisma.company.findMany();

  for (const company of companies) {
    const alerts: { title: string, message: string }[] = [];

    // 1. Employee Documents Expiry Check
    // QIDs: 60, 30, 15, 7 days
    const qidDays = [60, 30, 15, 7];
    for (const days of qidDays) {
      const docs = await prisma.employeeDocument.findMany({
        where: {
          employee: { companyId: company.id, status: EmployeeStatus.ACTIVE },
          docType: DocType.QID,
          expiryDate: getTargetDateRange(days)
        },
        include: { employee: true }
      });
      docs.forEach(doc => {
        alerts.push({
          title: `QID Expiring in ${days} days`,
          message: `Employee ${doc.employee.firstName} ${doc.employee.lastName} (Code: ${doc.employee.empCode}) QID will expire on ${doc.expiryDate.toDateString()}.`
        });
      });
    }

    // Passports: 180, 90, 30 days
    const passportDays = [180, 90, 30];
    for (const days of passportDays) {
      const docs = await prisma.employeeDocument.findMany({
        where: {
          employee: { companyId: company.id, status: EmployeeStatus.ACTIVE },
          docType: DocType.PASSPORT,
          expiryDate: getTargetDateRange(days)
        },
        include: { employee: true }
      });
      docs.forEach(doc => {
        alerts.push({
          title: `Passport Expiring in ${days} days`,
          message: `Employee ${doc.employee.firstName} ${doc.employee.lastName} (Code: ${doc.employee.empCode}) Passport will expire on ${doc.expiryDate.toDateString()}.`
        });
      });
    }

    // Visas & Health Cards: 30, 15 days
    const otherDays = [30, 15];
    for (const days of otherDays) {
      const docs = await prisma.employeeDocument.findMany({
        where: {
          employee: { companyId: company.id, status: EmployeeStatus.ACTIVE },
          docType: { in: [DocType.VISA, DocType.HEALTH_CARD] },
          expiryDate: getTargetDateRange(days)
        },
        include: { employee: true }
      });
      docs.forEach(doc => {
        alerts.push({
          title: `${doc.docType} Expiring in ${days} days`,
          message: `Employee ${doc.employee.firstName} ${doc.employee.lastName} (Code: ${doc.employee.empCode}) ${doc.docType} will expire on ${doc.expiryDate.toDateString()}.`
        });
      });
    }

    // 2. Company Documents Expiry Check (CR & Estab Card)
    // 60, 30 days
    const companyDocsDays = [60, 30];
    for (const days of companyDocsDays) {
      const crTarget = getTargetDateRange(days);
      const expiringCompanies = await prisma.company.findMany({
        where: {
          id: company.id,
          OR: [
            { crExpiry: crTarget },
            { establishmentExpiry: crTarget }
          ]
        }
      });

      expiringCompanies.forEach(comp => {
        if (comp.crExpiry && comp.crExpiry >= crTarget.gte && comp.crExpiry <= crTarget.lte) {
          alerts.push({
            title: `Company CR Expiring in ${days} days`,
            message: `The Commercial Registration for ${comp.nameEn} will expire on ${comp.crExpiry.toDateString()}.`
          });
        }
        if (comp.establishmentExpiry && comp.establishmentExpiry >= crTarget.gte && comp.establishmentExpiry <= crTarget.lte) {
          alerts.push({
            title: `Establishment Card Expiring in ${days} days`,
            message: `The Establishment Computer Card for ${comp.nameEn} will expire on ${comp.establishmentExpiry.toDateString()}.`
          });
        }
      });
    }

    // 3. Save alerts to database and dispatch email
    if (alerts.length > 0) {
      // Bulk insert into AlertNotification table
      await prisma.alertNotification.createMany({
        data: alerts.map(alert => ({
          companyId: company.id,
          title: alert.title,
          message: alert.message
        }))
      });

      // Send consolidated email to HR
      const hrUser = await prisma.user.findFirst({
        where: { 
          companyId: company.id, 
          role: {
            name: { contains: 'HR', mode: 'insensitive' }
          }
        }
      });

      const hrEmail = hrUser?.email || process.env.DEFAULT_HR_EMAIL;

      if (hrEmail) {
        const emailBody = alerts.map(a => `- **${a.title}**: ${a.message}`).join('\n');
        try {
          await transporter.sendMail({
            from: '"HRMS Expiry System" <noreply@hrms.com>',
            to: hrEmail,
            subject: `Daily Expiry Alerts for ${company.nameEn}`,
            text: `The following documents are expiring soon:\n\n${emailBody}`
          });
          console.log(`[Cron] Alert email sent to ${hrEmail}`);
        } catch (error) {
          console.error(`[Cron] Failed to send email to ${hrEmail}`, error);
        }
      }
    }
  }

  console.log('[Cron] Daily expiry checks completed.');
};

/**
 * Bootstraps the cron job.
 * Runs daily at 00:00 AST (UTC+3) -> Which is "0 0 * * *" with timezone 'Asia/Qatar'
 */
export const initExpiryCronJob = () => {
  cron.schedule('0 0 * * *', async () => {
    try {
      await runExpiryChecks();
    } catch (error) {
      console.error('[Cron Error] Failed to run expiry checks:', error);
    }
  }, {
    timezone: 'Asia/Qatar'
  });
  console.log('[System] Expiry Alert Cron Job initialized (Asia/Qatar 00:00).');
};
