import { z } from 'zod';

const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);

export const scanSchema = z.object({
  body: z.object({
    code: z.string().min(1).max(200),
    latitude,
    longitude,
    accuracy: z.number().nonnegative().nullish(),
    mocked: z.boolean().nullish()
  })
});

export const workPlaceSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Give the place a name').max(80),
    latitude,
    longitude,
    radiusM: z.number().int().min(30, 'The distance must be at least 30 metres').max(5000)
  })
});

export const qrSettingsSchema = z.object({
  body: z.object({ qrOnly: z.boolean() })
});
