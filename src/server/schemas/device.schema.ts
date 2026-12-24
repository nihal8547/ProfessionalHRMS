import { z } from 'zod';
import { DeviceBrand, ConnectionType } from '@prisma/client';

export const addDeviceSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Device name is required'),
    location: z.string().optional().nullable(),
    brand: z.nativeEnum(DeviceBrand).optional().default(DeviceBrand.ZKTECO),
    connectionType: z.nativeEnum(ConnectionType).optional().default(ConnectionType.DIRECT_TCP_IP),
    ipAddress: z.string().optional().nullable(),
    port: z.coerce.number().int().min(1).max(65535).optional().default(4370),
    commKey: z.coerce.number().int().optional().default(0),
    serialNumber: z.string().optional().nullable(),
    autoSyncEnabled: z.boolean().optional().default(true),
    syncIntervalMin: z.coerce.number().int().min(1).max(1440).optional().default(15)
  })
});

export const updateDeviceSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Device ID is required')
  }),
  body: z.object({
    name: z.string().min(1).optional(),
    location: z.string().optional().nullable(),
    brand: z.nativeEnum(DeviceBrand).optional(),
    connectionType: z.nativeEnum(ConnectionType).optional(),
    ipAddress: z.string().optional().nullable(),
    port: z.coerce.number().int().min(1).max(65535).optional(),
    commKey: z.coerce.number().int().optional(),
    serialNumber: z.string().optional().nullable(),
    autoSyncEnabled: z.boolean().optional(),
    syncIntervalMin: z.coerce.number().int().min(1).max(1440).optional()
  })
});
