import { z } from 'zod';

export const createShiftSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Shift name is required'),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must be in HH:MM format (e.g. 08:00)'),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'End time must be in HH:MM format (e.g. 17:00)'),
    splitStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().nullable(),
    splitEndTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().nullable(),
    colorCode: z.string().optional().default('#3b82f6'),
    isRamadan: z.boolean().optional().default(false),
    isOutdoor: z.boolean().optional().default(false)
  })
});

export const updateShiftSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Shift ID is required')
  }),
  body: z.object({
    name: z.string().min(1).optional(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    splitStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().nullable(),
    splitEndTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().nullable(),
    colorCode: z.string().optional(),
    isRamadan: z.boolean().optional(),
    isOutdoor: z.boolean().optional()
  })
});
