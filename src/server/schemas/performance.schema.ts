import { z } from 'zod';
import { DisciplinaryType } from '@prisma/client';

export const createDisciplinaryActionSchema = z.object({
  body: z.object({
    employeeId: z.string().uuid(),
    type: z.nativeEnum(DisciplinaryType),
    date: z.string(),
    reason: z.string().min(5),
    deductionAmount: z.number().optional()
  })
});

export const updateDisciplinaryActionSchema = z.object({
  body: z.object({
    status: z.enum(['ACTIVE', 'APPEALED', 'RESOLVED']).optional(),
    type: z.nativeEnum(DisciplinaryType).optional(),
    date: z.string().optional(),
    reason: z.string().min(5).optional(),
    deductionAmount: z.number().optional()
  }),
  params: z.object({
    id: z.string().uuid()
  })
});

export const deleteDisciplinaryActionSchema = z.object({
  params: z.object({
    id: z.string().uuid()
  })
});

export const createPerformanceAppraisalSchema = z.object({
  body: z.object({
    employeeId: z.string().uuid(),
    reviewPeriod: z.string().min(3),
    rating: z.number().min(1).max(5),
    comments: z.string().optional()
  })
});

export const updatePerformanceAppraisalSchema = z.object({
  body: z.object({
    reviewPeriod: z.string().min(3).optional(),
    rating: z.number().min(1).max(5).optional(),
    comments: z.string().optional()
  }),
  params: z.object({
    id: z.string().uuid()
  })
});

export const deletePerformanceAppraisalSchema = z.object({
  params: z.object({
    id: z.string().uuid()
  })
});
