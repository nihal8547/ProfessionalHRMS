import { z } from 'zod';

export const createReportTemplateSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Report name is required'),
    description: z.string().optional(),
    module: z.string().min(1, 'Module name is required'), // e.g., 'EMPLOYEES', 'PAYROLL'
    configuration: z.record(z.any()), // Can be more strictly typed later based on frontend needs
    isPublic: z.boolean().optional().default(false)
  })
});

export const updateReportTemplateSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    module: z.string().min(1).optional(),
    configuration: z.record(z.any()).optional(),
    isPublic: z.boolean().optional()
  })
});

export const scheduleReportSchema = z.object({
  body: z.object({
    templateId: z.string().uuid('Invalid template ID'),
    cronExpression: z.string().min(1, 'Cron expression is required'),
    emailRecipients: z.array(z.string().email('Invalid email address')).min(1, 'At least one recipient is required'),
    format: z.enum(['PDF', 'EXCEL', 'CSV']).default('PDF'),
    status: z.enum(['ACTIVE', 'PAUSED']).default('ACTIVE')
  })
});

export const generateReportSchema = z.object({
  body: z.object({
    module: z.enum(['EMPLOYEES', 'ATTENDANCE', 'PAYROLL']),
    filters: z.record(z.any()).optional().default({}), // Ideally should be strictly typed per module
    page: z.number().int().min(1).optional().default(1),
    limit: z.number().int().min(1).max(5000).optional().default(50),
    columns: z.array(z.object({
      field: z.string(),
      headerName: z.string().optional()
    })).optional()
  })
});
