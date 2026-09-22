import { prisma } from '../lib/prisma';
import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { ZkTcpService } from '../services/devices/zk-tcp.service';



export function initDeviceSyncCronJob() {
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    console.log('[Cron] Running scheduled biometric device sync...');
    
    try {
      const devices = await prisma.biometricDevice.findMany({
        where: {
          connectionType: 'DIRECT_TCP_IP',
          autoSyncEnabled: true
        }
      });

      for (const device of devices) {
        try {
          // Verify if it's time to sync based on syncIntervalMin
          const now = new Date();
          const lastSync = device.lastSyncAt || new Date(0);
          
          const diffMinutes = Math.floor((now.getTime() - lastSync.getTime()) / 60000);
          
          if (diffMinutes >= device.syncIntervalMin) {
            console.log(`[Cron] Syncing device ${device.name} (${device.ipAddress})...`);
            await ZkTcpService.syncAttendanceLogs(device.id);
          }
        } catch (error: any) {
          console.error(`[Cron] Failed to sync device ${device.name}:`, error.message);
        }
      }
    } catch (error) {
      console.error('[Cron] Error in device sync job:', error);
    }
  });
}
