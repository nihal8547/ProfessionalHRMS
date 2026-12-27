import { z } from 'zod';
import { OvertimeRateType, OvertimeStatus } from '@prisma/client';

export const logOvertimeSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Employee is required'),
    date: z.coerce.date({ invalid_type_error: 'Valid date is required' }),
    hours: z.coerce.number().positive('Overtime hours must be greater than 0').max(12, 'Overtime cannot exceed 12 hours per day'),
    rateType: z.nativeEnum(OvertimeRateType).optional().default(OvertimeRateType.DAY_REGULAR),
    reason: z.string().max(300, 'Reason cannot exceed 300 characters').optional().or(z.literal(''))
  })
});

export const logBulkOvertimeSchema = z.object({
  body: z.object({
    entries: z.array(
      z.object({
        employeeId: z.string().min(1, 'Employee is required'),
        date: z.coerce.date({ invalid_type_error: 'Valid date is required' }),
        hours: z.coerce.number().positive('Overtime hours must be greater than 0').max(12, 'Overtime cannot exceed 12 hours per day'),
        rateType: z.nativeEnum(OvertimeRateType).optional().default(OvertimeRateType.DAY_REGULAR),
        reason: z.string().max(300, 'Reason cannot exceed 300 characters').optional().or(z.literal(''))
      })
    ).min(1, 'At least one overtime entry is required')
  })
});

export const updateOvertimeSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Overtime ID is required')
  }),
  body: z.object({
    employeeId: z.string().optional(),
    date: z.coerce.date().optional(),
    status: z.nativeEnum(OvertimeStatus).optional(),
    hours: z.coerce.number().positive().max(12).optional(),
    rateType: z.nativeEnum(OvertimeRateType).optional(),
    reason: z.string().optional().nullable().or(z.literal(''))
  }).passthrough()
});
