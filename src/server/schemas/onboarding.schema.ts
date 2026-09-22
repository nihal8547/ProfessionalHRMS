import { z } from 'zod';

export const createCandidateSchema = z.object({
  body: z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    email: z.string().email(),
    phone: z.string().optional(),
    passportNumber: z.string().optional(),
    nationality: z.string().optional(),
    appliedPosition: z.string().min(2),
    expectedSalary: z.number().optional()
  })
});
export const updateCandidateSchema = z.object({
  body: z.object({
    firstName: z.string().min(2).optional(),
    lastName: z.string().min(2).optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    passportNumber: z.string().optional(),
    nationality: z.string().optional(),
    appliedPosition: z.string().min(2).optional(),
    expectedSalary: z.number().optional()
  }),
  params: z.object({
    id: z.string().uuid()
  })
});

export const updateCandidateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['APPLIED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED'])
  }),
  params: z.object({
    id: z.string().uuid()
  })
});

export const updateChecklistSchema = z.object({
  body: z.object({
    offerLetterSigned: z.boolean().optional(),
    visaApplied: z.boolean().optional(),
    visaApproved: z.boolean().optional(),
    medicalCommissionPassed: z.boolean().optional(),
    fingerprintsDone: z.boolean().optional(),
    qidIssued: z.boolean().optional(),
  }),
  params: z.object({
    candidateId: z.string().uuid()
  })
});
