import cron from 'node-cron';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { EmailService } from '../services/email.service';

export const initPerformanceTriggersJob = () => {
  // Run daily at 09:00 AM
  cron.schedule('0 9 * * *', async () => {
    logger.info('[CRON] Running Performance Triggers Job...');
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Find pending appraisals where due date is close/passed 
      // and a reminder hasn't been sent in the last 24 hours
      const pendingAppraisals = await prisma.performanceAppraisal.findMany({
        where: {
          status: { in: ['SELF_EVALUATION_PENDING', 'MANAGER_EVALUATION_PENDING'] },
          OR: [
            { lastReminderSentAt: null },
            { lastReminderSentAt: { lt: oneDayAgo } }
          ],
        },
        include: { 
          employee: { include: { company: true, user: true } },
        }
      });

      let remindersSent = 0;

      for (const appraisal of pendingAppraisals) {
        let title = '';
        let message = '';
        let targetEmail = '';
        
        if (appraisal.status === 'SELF_EVALUATION_PENDING') {
          title = 'Action Required: Self Evaluation';
          message = `Your self-evaluation for ${appraisal.reviewPeriod} is pending. Please complete it as soon as possible.`;
          targetEmail = appraisal.employee.user?.email || '';
        } else if (appraisal.status === 'MANAGER_EVALUATION_PENDING') {
          title = 'Action Required: Manager Evaluation';
          message = `Manager evaluation for ${appraisal.employee.firstName} ${appraisal.employee.lastName} (${appraisal.reviewPeriod}) is pending.`;
          
          if (appraisal.reviewerId) {
            const reviewer = await prisma.user.findUnique({ where: { id: appraisal.reviewerId } });
            targetEmail = reviewer?.email || '';
          }
        }

        // Create an alert notification for the user who needs to take action
        await prisma.alertNotification.create({
          data: {
            companyId: appraisal.employee.companyId,
            title,
            message,
            isRead: false
          }
        });

        // Send email if a target email is found
        if (targetEmail) {
          try {
            await EmailService.sendAlertNotification(appraisal.employee.companyId, targetEmail, title, message);
          } catch (emailErr) {
            logger.error(`Failed to send email to ${targetEmail} for appraisal ${appraisal.id}`);
          }
        }

        // Update the lastReminderSentAt
        await prisma.performanceAppraisal.update({
          where: { id: appraisal.id },
          data: { lastReminderSentAt: now }
        });
        
        remindersSent++;
      }

      logger.info(`[CRON] Performance Triggers Job completed. Sent ${remindersSent} reminders.`);
    } catch (error) {
      logger.error('[CRON] Performance Triggers Job failed:', error);
    }
  });
};
