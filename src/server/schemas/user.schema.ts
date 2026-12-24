import { z } from 'zod';

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email('Valid email address is required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    roleId: z.string().optional().nullable(),
    isActive: z.boolean().optional().default(true)
  })
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'User ID is required')
  }),
  body: z.object({
    email: z.string().email().optional(),
    roleId: z.string().optional().nullable(),
    isActive: z.boolean().optional()
  })
});

export const resetPasswordSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'User ID is required')
  }),
  body: z.object({
    password: z.string().min(6, 'New password must be at least 6 characters')
  })
});
