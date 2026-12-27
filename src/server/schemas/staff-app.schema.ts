import { LeaveType } from '@prisma/client';
import { z } from 'zod';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a day').refine((d) => !Number.isNaN(Date.parse(d)), 'Choose a real day');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Write the time as 07:00');
/** Only files saved by our own upload endpoint. */
const file = z.string().regex(/^\/uploads\/images\/[\w.-]+$/, 'Add the photo again').optional();
const words = (max: number) => z.string().trim().max(max);

export const daysSchema = z.object({ query: z.object({ from: date, to: date }) });

export const requestSchemas = {
  leave: z.object({
    type: z.enum([LeaveType.ANNUAL, LeaveType.SICK, LeaveType.UNPAID, LeaveType.HAJJ, LeaveType.MATERNITY]),
    from: date, to: date, reason: words(500).optional(), file
  }).refine((d) => d.to >= d.from, { message: 'The last day is before the first day', path: ['to'] }),
  overtime: z.object({ date, minutes: z.number().int().min(1, 'Write how long').max(720, 'At most 12 hours a day'), reason: words(300).min(1, 'Write what you did') }),
  expense: z.object({
    category: words(60).min(1), amount: z.number().positive('Write the amount').max(1_000_000), date,
    description: words(500).min(1, 'Write what it was'), file
  }),
  loan: z.object({
    type: words(60).min(1), amount: z.number().positive('Write the amount').max(10_000_000), months: z.number().int().min(1).max(60),
    reason: words(500).min(1, 'Write the reason')
  }),
  letter: z.object({
    type: z.enum(['SALARY_CERTIFICATE', 'NOC_DRIVING', 'NOC_VISA', 'EXPERIENCE_CERT']),
    addressee: words(200).min(1, 'Write who it is for'), language: z.enum(['EN', 'AR', 'BILINGUAL']), note: words(300).optional()
  }),
  timefix: z.object({ date, in: time, out: time.optional(), reason: words(100).min(1), note: words(300).optional() })
};

export const profileSchema = z.object({
  body: z.object({
    phone: words(30).regex(/^[+\d][\d\s-]{6,}$/, 'Write a real phone number').optional(),
    bankName: words(100).min(1, 'Write the bank').optional(),
    bankIban: z.string().transform((v) => v.replace(/\s+/g, '').toUpperCase())
      .pipe(z.string().regex(/^QA\d{2}[A-Z]{4}[A-Z0-9]{21}$/, 'A Qatar IBAN starts with QA and has 29 letters and numbers')).optional(),
    photo: file
  }).strict()
});

export const passwordSchema = z.object({
  body: z.object({
    current: z.string().min(1, 'Write the password you have now'),
    next: z.string().min(8, 'Use at least 8 letters or numbers').max(72, 'Use at most 72 letters or numbers')
  })
});
