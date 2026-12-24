import { z } from 'zod';

const candidateStatusEnum = z.enum(['APPLIED', 'INTERVIEWING', 'OFFERED', 'HIRED', 'REJECTED']);

export const createCandidateSchema = z.object({
  body: z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    email: z.string().email(),
    phone: z.string().nullable().optional(),
    passportNumber: z.string().nullable().optional(),
    nationality: z.string().nullable().optional(),
    appliedPosition: z.string().min(2),
    expectedSalary: z.union([z.number(), z.string(), z.null()]).optional(),
    status: candidateStatusEnum.optional(),
    cvUrl: z.string().nullable().optional(),
    cvFileName: z.string().nullable().optional(),
    experienceYears: z.string().nullable().optional(),
    education: z.string().nullable().optional(),
    skills: z.string().nullable().optional(),
    currentLocation: z.string().nullable().optional(),
    noticePeriod: z.string().nullable().optional(),
    cvSummary: z.string().nullable().optional(),
  })
});
export const updateCandidateSchema = z.object({
  body: z.object({
    firstName: z.string().min(2).optional(),
    lastName: z.string().min(2).optional(),
    email: z.string().email().optional(),
    phone: z.string().nullable().optional(),
    passportNumber: z.string().nullable().optional(),
    nationality: z.string().nullable().optional(),
    appliedPosition: z.string().min(2).optional(),
    expectedSalary: z.union([z.number(), z.string(), z.null()]).optional(),
    status: candidateStatusEnum.optional(),
    cvUrl: z.string().nullable().optional(),
    cvFileName: z.string().nullable().optional(),
    experienceYears: z.string().nullable().optional(),
    education: z.string().nullable().optional(),
    skills: z.string().nullable().optional(),
    currentLocation: z.string().nullable().optional(),
    noticePeriod: z.string().nullable().optional(),
    cvSummary: z.string().nullable().optional(),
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
