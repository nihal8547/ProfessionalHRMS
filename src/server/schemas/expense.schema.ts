import { z } from 'zod';

export const submitExpenseSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Employee is required'),
    category: z.string().min(1, 'Category is required'),
    amount: z.coerce.number().positive('Expense amount must be greater than 0'),
    description: z.string().min(1, 'Description is required').max(500),
    claimDate: z.coerce.date().optional()
  })
});

export const updateExpenseSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Expense ID is required')
  }),
  body: z.object({
    status: z.enum(['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PAID']),
    remarks: z.string().optional()
  })
});
