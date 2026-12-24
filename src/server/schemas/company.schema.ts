import { z } from 'zod';

export const updateCompanySettingsSchema = z.object({
  body: z.object({
    companyNameEn: z.string().min(1, 'Company name in English is required').optional(),
    companyNameAr: z.string().optional().nullable().or(z.literal('')),
    crNumber: z.string().optional().nullable().or(z.literal('')),
    crExpiry: z.string().optional().nullable().or(z.literal('')),
    computerCardNumber: z.string().optional().nullable().or(z.literal('')),
    computerCardExpiry: z.string().optional().nullable().or(z.literal('')),
    molEmployerId: z.string().optional().nullable().or(z.literal('')),
    baladiyaLicenseNumber: z.string().optional().nullable().or(z.literal('')),
    baladiyaExpiry: z.string().optional().nullable().or(z.literal('')),
    corporateBankName: z.string().optional().nullable().or(z.literal('')),
    bankSwiftCode: z.string().optional().nullable().or(z.literal('')),
    corporateIban: z.string().optional().nullable().or(z.literal('')),
    documentHeader: z.string().optional().nullable().or(z.literal('')),
    documentFooter: z.string().optional().nullable().or(z.literal('')),
    logoUrl: z.string().optional().nullable().or(z.literal('')),
    standardWorkingHours: z.coerce.number().min(1).max(24).optional().nullable(),
    ramadanModeActive: z.boolean().optional().nullable(),
    summerBanActive: z.boolean().optional().nullable(),
    standardOtMultiplier: z.coerce.number().optional().nullable(),
    holidayOtMultiplier: z.coerce.number().optional().nullable()
  }).passthrough()
});

export const uploadCompanyDocumentSchema = z.object({
  body: z.object({
    type: z.string().min(1, 'Document type is required'),
    documentUrl: z.string().min(1, 'Document URL is required'),
    expiryDate: z.coerce.date({ invalid_type_error: 'Valid expiry date is required' })
  })
});
