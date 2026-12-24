import { z } from 'zod';
import { PayrollStatus } from '@prisma/client';

export const lockPayrollSchema = z.object({
  body: z.object({
    month: z.union([
      z.string().regex(/^\d{4}-\d{2}$/, 'Month format must be YYYY-MM'),
      z.coerce.number().min(1, 'Month must be between 1 and 12').max(12, 'Month must be between 1 and 12')
    ]).optional(),
    year: z.coerce.number().min(2020, 'Year must be 2020 or later').max(2050, 'Year must be 2050 or earlier').optional()
  })
});

export const updatePayrollStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Payroll batch ID is required')
  }),
  body: z.object({
    status: z.nativeEnum(PayrollStatus, { errorMap: () => ({ message: 'Invalid payroll status' }) })
  })
});

export const generateSifSchema = z.object({
  body: z.object({
    month: z.string().regex(/^\d{4}-\d{2}$/, 'Month parameter must be in YYYY-MM format (e.g. 2026-10)')
  })
});
