import cron from 'node-cron';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { EmailService } from '../services/email.service';
import * as xlsx from 'xlsx';

export const initReportSchedulerJob = () => {
  // Run every hour to check for due reports
  cron.schedule('0 * * * *', async () => {
    logger.info('[CRON] Running Report Scheduler Job...');
    try {
      // Find active schedules
      const activeSchedules = await prisma.reportSchedule.findMany({
        where: { status: 'ACTIVE' },
        include: { template: true, user: true }
      });

      for (const schedule of activeSchedules) {
        // Here you would check if cron expression matches current time using cron-parser
        // For demonstration, we'll assume it's time to run if this job fires.

        logger.info(`[CRON] Generating scheduled report for template ${schedule.template.name}`);
        
        // 1. Generate data based on template configuration
        let data: any[] = [];
        const filters = (schedule.template.configuration as any)?.filters || {};
        const columns = (schedule.template.configuration as any)?.columns || [];
        
        if (schedule.template.module === 'EMPLOYEES') {
          const rawData = await prisma.employee.findMany({
            where: { companyId: schedule.template.companyId, ...filters },
            take: 200 // For production, this should be properly batched or streamed
          });
          data = rawData.map(emp => {
            const mapped: any = {};
            columns.forEach((col: any) => {
              mapped[col.field] = (emp as any)[col.field];
            });
            return mapped;
          });
        }
        
        // 2. Format to Excel
        const ws = xlsx.utils.json_to_sheet(data);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, "Report");
        
        const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
        
        // 3. Email to recipients
        if (schedule.emailRecipients && (schedule.emailRecipients as any).length > 0) {
          const toList = (schedule.emailRecipients as any).join(', ');
          const subject = `Scheduled Report: ${schedule.template.name}`;
          const html = `<p>Please find attached the scheduled report for <b>${schedule.template.name}</b>.</p>`;
          const attachments = [
            {
              filename: `${schedule.template.name}_Report.xlsx`,
              content: buffer,
            }
          ];

          await EmailService.sendEmail(schedule.template.companyId, toList, subject, html, attachments);
          logger.info(`[CRON] Report emailed to ${toList}`);
        }
      }
    } catch (error) {
      logger.error('[CRON] Error in Report Scheduler Job:', error);
    }
  });
};
