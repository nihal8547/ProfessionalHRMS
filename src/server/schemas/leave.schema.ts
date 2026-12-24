import { z } from 'zod';
import { LeaveType, LeaveStatus } from '@prisma/client';

export const applyLeaveSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Employee ID is required'),
    leaveType: z.nativeEnum(LeaveType, { errorMap: () => ({ message: 'Invalid leave type' }) }),
    startDate: z.coerce.date({ invalid_type_error: 'Valid start date is required' }),
    endDate: z.coerce.date({ invalid_type_error: 'Valid end date is required' }),
    daysRequested: z.number().positive('Days requested must be greater than 0'),
    reason: z.string().max(500, 'Reason cannot exceed 500 characters').optional().or(z.literal(''))
  }).refine((data) => data.endDate >= data.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate']
  })
});

export const updateLeaveStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Leave request ID is required')
  }),
  body: z.object({
    status: z.nativeEnum(LeaveStatus, { errorMap: () => ({ message: 'Invalid status' }) }),
    rejectionReason: z.string().optional()
  })
});

export const calculateLeavePreviewSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Employee ID is required'),
    leaveType: z.nativeEnum(LeaveType),
    startDate: z.coerce.date(),
    endDate: z.coerce.date()
  }).refine((data) => data.endDate >= data.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate']
  })
});

export const updateLeaveBalanceSchema = z.object({
  params: z.object({
    employeeId: z.string().min(1, 'Employee ID is required')
  }),
  body: z.object({
    leaveBalance: z.preprocess((val) => (val === null || val === undefined || val === '' ? null : Number(val)), z.number().min(0, 'Leave balance cannot be negative').nullable().optional()),
    annualLeaveDays: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().min(0).max(365).optional()),
    asOfDate: z.string().optional().nullable(),
    remarks: z.string().max(250).optional().nullable().or(z.literal('')),
    isAuto: z.boolean().optional()
  })
});
