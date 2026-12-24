import { z } from 'zod';

export const registerTenantSchema = z.object({
  body: z.object({
    companyNameEn: z.string().min(2, 'Company Name (English) must be at least 2 characters'),
    companyNameAr: z.string().optional().or(z.literal('')),
    crNumber: z.string().optional().or(z.literal('')),
    molId: z.string().optional().or(z.literal('')),
    phone: z.string().optional().or(z.literal('')),
    adminName: z.string().min(2, 'Admin full name must be at least 2 characters'),
    adminEmail: z.string().email('Valid admin email is required'),
    adminPassword: z.string().min(6, 'Admin password must be at least 6 characters'),
    selectedPlanCode: z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']).optional()
  })
});

export const saasAdminLoginSchema = z.object({
  body: z.object({
    email: z.string().email('Valid admin email is required'),
    password: z.string().min(1, 'Password is required')
  })
});

export const updateTenantSubscriptionSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Company ID is required')
  }),
  body: z.object({
    planId: z.string().optional(),
    planCode: z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']).optional(),
    status: z.enum(['TRIALING', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELED', 'EXPIRED']).optional(),
    cycle: z.enum(['MONTHLY', 'ANNUAL']).optional(),
    extendDays: z.coerce.number().int().min(1).max(365).optional()
  })
});
