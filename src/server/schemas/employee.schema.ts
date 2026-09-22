import { z } from 'zod';
import { DocType, EmployeeStatus } from '@prisma/client';

export const createEmployeeSchema = z.object({
  body: z.object({
    empCode: z.string().optional(),
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    qidNumber: z.string().regex(/^\d{11}$/, 'QID must be exactly 11 digits'),
    passportNumber: z.string().min(5, 'Passport number is required'),
    nationality: z.string().optional().default('Unknown'),
    joinDate: z.coerce.date({ invalid_type_error: 'Invalid date string' }),
    basicSalary: z.number().positive('Basic salary must be greater than 0'),
    housingAllowance: z.number().nonnegative().default(0),
    transportAllowance: z.number().nonnegative().default(0),
    otherAllowances: z.number().nonnegative().default(0),
    bankIban: z.string().regex(/^QA[a-zA-Z0-9]{27}$/, 'IBAN must start with QA and be exactly 29 characters long').optional().or(z.literal('')),
    bankName: z.string().optional(),
    department: z.string().optional(),
    designation: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    probationPeriod: z.number().optional(),
    status: z.nativeEnum(EmployeeStatus).optional(),
    createLogin: z.boolean().optional(),
    password: z.string().optional(),
    role: z.string().optional(),
    profileImageUrl: z.string().optional(),
    documents: z.array(z.object({
      docType: z.nativeEnum(DocType).or(z.string()),
      title: z.string().optional(),
      documentUrl: z.string(),
      expiryDate: z.coerce.date({ invalid_type_error: 'Invalid expiry date' }).optional()
    })).optional()
  }).passthrough()
});

export const updateEmployeeSchema = z.object({
  body: z.object({
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    passportNumber: z.string().min(5).optional(),
    nationality: z.string().min(2).optional(),
    basicSalary: z.number().positive().optional(),
    housingAllowance: z.number().nonnegative().optional(),
    transportAllowance: z.number().nonnegative().optional(),
    otherAllowances: z.number().nonnegative().optional(),
    bankIban: z.string().regex(/^QA[a-zA-Z0-9]{27}$/).optional().or(z.literal('')),
    profileImageUrl: z.string().optional(),
    status: z.nativeEnum(EmployeeStatus).optional()
  }).passthrough()
});

export const addDocumentSchema = z.object({
  body: z.object({
    docType: z.nativeEnum(DocType),
    documentUrl: z.string().url(),
    expiryDate: z.coerce.date({ invalid_type_error: 'Invalid expiry date' })
  })
});

export const getEmployeesQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    status: z.nativeEnum(EmployeeStatus).optional()
  })
});
