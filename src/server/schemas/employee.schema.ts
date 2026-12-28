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
    basicSalary: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().nonnegative()).default(0),
    housingAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().nonnegative()).default(0),
    transportAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().nonnegative()).default(0),
    otherAllowances: z.preprocess((val) => (val === '' || val === undefined || val === null ? 0 : Number(val)), z.number().nonnegative()).default(0),
    bankIban: z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), z.string().regex(/^QA[a-zA-Z0-9]{27}$/i, 'IBAN must start with QA and be exactly 29 characters long').optional().nullable()),
    bankName: z.string().optional().nullable().or(z.literal('')),
    department: z.string().optional().nullable().or(z.literal('')),
    designation: z.string().optional().nullable().or(z.literal('')),
    email: z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), z.string().email().optional().nullable()),
    phone: z.string().optional().nullable().or(z.literal('')),
    probationPeriod: z.preprocess((val) => (val === '' || val === undefined || val === null ? 180 : Number(val)), z.number().optional()),
    status: z.nativeEnum(EmployeeStatus).optional(),
    createLogin: z.boolean().optional(),
    password: z.string().optional(),
    role: z.string().optional().nullable(),
    employeeCategory: z.string().optional().default('Office'),
    customLeaveBalance: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().min(0).optional().nullable()),
    annualLeaveDays: z.preprocess((val) => (val === '' || val === undefined || val === null ? 30 : Number(val)), z.number().min(0).max(365).optional()),
    leaveBalanceAsOf: z.coerce.date().optional().nullable(),
    leaveBalanceRemarks: z.string().optional().nullable().or(z.literal('')),
    profileImageUrl: z.string().optional().nullable().or(z.literal('')),
    documents: z.array(z.object({
      docType: z.nativeEnum(DocType).or(z.string()),
      title: z.string().optional().nullable(),
      documentUrl: z.string(),
      expiryDate: z.coerce.date({ invalid_type_error: 'Invalid expiry date' }).optional().nullable()
    })).optional()
  }).passthrough()
});

export const updateEmployeeSchema = z.object({
  body: z.object({
    empCode: z.string().min(1, 'Employee ID cannot be empty').optional(),
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    qidNumber: z.string().regex(/^\d{11}$/, 'QID must be exactly 11 digits').optional(),
    passportNumber: z.string().min(5).optional(),
    nationality: z.string().min(2).optional(),
    department: z.string().optional(),
    designation: z.string().optional(),
    joinDate: z.coerce.date().optional(),
    probationPeriod: z.coerce.number().min(0).max(180).optional(),
    basicSalary: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().nonnegative().optional()),
    housingAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().nonnegative().optional()),
    transportAllowance: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().nonnegative().optional()),
    otherAllowances: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().nonnegative().optional()),
    bankIban: z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), z.string().regex(/^QA[a-zA-Z0-9]{27}$/i).optional().nullable()),
    bankName: z.string().optional().nullable().or(z.literal('')),
    phone: z.string().optional().nullable().or(z.literal('')),
    profileImageUrl: z.string().optional().nullable().or(z.literal('')),
    employeeCategory: z.string().optional(),
    customLeaveBalance: z.preprocess((val) => (val === '' || val === undefined ? undefined : val === null ? null : Number(val)), z.number().min(0).optional().nullable()),
    annualLeaveDays: z.preprocess((val) => (val === '' || val === undefined || val === null ? undefined : Number(val)), z.number().min(0).max(365).optional()),
    leaveBalanceAsOf: z.coerce.date().optional().nullable(),
    leaveBalanceRemarks: z.string().optional().nullable().or(z.literal('')),
    status: z.nativeEnum(EmployeeStatus).optional(),
    documents: z.array(z.object({
      id: z.string().optional(), // a paper that is already saved
      docType: z.nativeEnum(DocType).optional(),
      title: z.string().optional().nullable(),
      documentUrl: z.string(),
      expiryDate: z.coerce.date({ invalid_type_error: 'Invalid expiry date' }).optional().nullable()
    }).refine((d) => d.id || d.docType, 'Say what kind of paper it is')).optional(),
    removedDocumentIds: z.array(z.string()).optional()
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
