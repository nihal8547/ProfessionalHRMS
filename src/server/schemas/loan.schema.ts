import { z } from 'zod';

export const issueLoanSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Employee is required'),
    type: z.string().min(1, 'Loan type is required').default('Personal Loan'),
    totalAmount: z.coerce.number().positive('Loan amount must be greater than 0'),
    installments: z.coerce.number().int().min(1, 'Installments must be at least 1 month').max(60, 'Maximum installment period is 60 months'),
    reason: z.string().max(500, 'Reason cannot exceed 500 characters').optional().or(z.literal(''))
  })
});

export const updateLoanSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Loan ID is required')
  }),
  body: z.object({
    status: z.enum(['ACTIVE', 'CLOSED', 'DEFAULTED', 'PAUSED']).optional(),
    monthlyDeduction: z.coerce.number().positive('Monthly deduction must be positive').optional(),
    remainingAmount: z.coerce.number().min(0, 'Remaining amount cannot be negative').optional()
  })
});
