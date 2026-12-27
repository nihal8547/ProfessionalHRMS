import { prisma } from '../lib/prisma';
import { fromDeviceClock } from '../lib/qatar-time';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { PunchProcessorService } from '../services/devices/punch-processor.service';



export class DevicePushController {
  /**
   * Device Handshake (ADMS initial connection)
   * GET /api/v1/devices/adms/cdata?SN=xxxxx
   */
  public static async handshake(req: Request, res: Response, next: NextFunction) {
    try {
      const sn = req.query.SN as string;
      if (!sn) {
        return res.status(400).send('SN required');
      }

      // Check if device exists
      const device = await prisma.biometricDevice.findFirst({ where: { serialNumber: sn } });
      if (!device) {
        return res.status(401).send('UNKNOWN_DEVICE');
      }

      // ADMS Response: Registry=OK
      res.status(200).send('GET OPTION FROM: ' + sn + '\nRegistry=OK\n');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Device Push Data (ADMS sending punch logs)
   * POST /api/v1/devices/adms/cdata?SN=xxxxx&table=ATTLOG
   */
  public static async receiveData(req: Request, res: Response, next: NextFunction) {
    try {
      const sn = req.query.SN as string;
      const table = req.query.table as string;
      
      if (!sn || table !== 'ATTLOG') {
        // We only care about ATTLOG for now, return OK to acknowledge other tables
        return res.status(200).send('OK');
      }

      const device = await prisma.biometricDevice.findFirst({ where: { serialNumber: sn } });
      if (!device) {
        return res.status(401).send('UNKNOWN_DEVICE');
      }

      // ADMS payload is typically raw text in req.body
      // Format: UserID \t Time \t State \t VerifyMode \n
      const rawData = req.body.toString();
      const lines = rawData.split('\n').filter((l: string) => l.trim() !== '');

      const logsToInsert = [];
      for (const line of lines) {
        const parts = line.split('\t');
        if (parts.length >= 3) {
          const userId = parts[0].trim();
          const timestampStr = parts[1].trim(); // Format: YYYY-MM-DD HH:MM:SS
          const state = parseInt(parts[2].trim(), 10);

          logsToInsert.push({
            deviceId: device.id,
            deviceUserId: userId,
            timestamp: fromDeviceClock(new Date(timestampStr)),
            punchType: DevicePushController.mapAdmsState(state),
            isProcessed: false
          });
        }
      }

      if (logsToInsert.length > 0) {
        await prisma.rawAttendanceLog.createMany({
          data: logsToInsert,
          skipDuplicates: true
        });

        // Trigger asynchronous processing
        PunchProcessorService.processRawLogs(device.companyId).catch(console.error);
        
        // Update device last heartbeat
        await prisma.biometricDevice.update({
          where: { id: device.id },
          data: { status: 'ONLINE', lastSyncAt: new Date(), lastHeartbeat: new Date() }
        });
      }

      res.status(200).send('OK');
    } catch (error) {
      next(error);
    }
  }

  private static mapAdmsState(state: number): string {
    switch (state) {
      case 0: return 'CHECK_IN';
      case 1: return 'CHECK_OUT';
      case 2: return 'BREAK_OUT';
      case 3: return 'BREAK_IN';
      case 4: return 'OT_IN';
      case 5: return 'OT_OUT';
      default: return 'CHECK_IN';
    }
  }
}
