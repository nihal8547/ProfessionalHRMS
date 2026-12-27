import { fromDeviceClock } from '../../lib/qatar-time';
import { prisma } from '../../lib/prisma';
import { PrismaClient, DeviceStatus } from '@prisma/client';
import net from 'net';

// @ts-ignore - node-zklib doesn't have built-in official types
import ZKLib from 'node-zklib';



export interface TestConnectionResult {
  success: boolean;
  message: string;
  latencyMs?: number;
  firmwareVersion?: string;
  serialNumber?: string;
  usersCount?: number;
  logsCount?: number;
  error?: string;
}

export interface SyncLogsResult {
  success: boolean;
  totalFetched: number;
  newLogsInserted: number;
  lastSyncedTimestamp?: Date;
  error?: string;
}

export class ZkTcpService {
  /**
   * 1. മെഷീൻ കണക്റ്റിവിറ്റി ടെസ്റ്റ് ചെയ്യുക (Test Ping & Diagnostics)
   */
  static async testConnection(deviceId: string): Promise<TestConnectionResult> {
    const device = await prisma.biometricDevice.findUnique({
      where: { id: deviceId },
    });

    if (!device || !device.ipAddress) {
      return {
        success: false,
        message: 'ഡിവൈസ് അല്ലെങ്കിൽ IP Address കണ്ടെത്താനായില്ല.',
      };
    }

    const startTime = Date.now();
    const zk = new ZKLib(device.ipAddress, device.port || 4370, 5000, 4000);

    try {
      // സോക്കറ്റ് ഉണ്ടാക്കി മെഷീനിലേക്ക് കണക്ട് ചെയ്യുന്നു
      await zk.createSocket();

      // ഡിവൈസ് വിവരങ്ങൾ എടുക്കുന്നു
      const version = await zk.getversion().catch(() => 'Unknown');
      const serialNumber = await zk.getSerialNumber().catch(() => 'N/A');
      const users = await zk.getUsers().catch(() => ({ data: [] }));
      const logs = await zk.getAttendances().catch(() => ({ data: [] }));

      const latencyMs = Date.now() - startTime;

      // ഡിവൈസ് സ്റ്റാറ്റസ് ONLINE ആയി അപ്ഡേറ്റ് ചെയ്യുന്നു
      await prisma.biometricDevice.update({
        where: { id: deviceId },
        data: {
          status: DeviceStatus.ONLINE,
          lastHeartbeat: new Date(),
          serialNumber: serialNumber !== 'N/A' ? serialNumber : device.serialNumber,
        },
      });

      return {
        success: true,
        message: 'മെഷീനുമായി വിജയകരമായി ബന്ധിപ്പിച്ചു.',
        latencyMs,
        firmwareVersion: version,
        serialNumber,
        usersCount: users?.data ? users.data.length : 0,
        logsCount: logs?.data ? logs.data.length : 0,
      };
    } catch (error: any) {
      // പരാജയപ്പെട്ടാൽ OFFLINE / ERROR ആക്കുന്നു
      await prisma.biometricDevice.update({
        where: { id: deviceId },
        data: { status: DeviceStatus.ERROR, lastHeartbeat: new Date() },
      });

      return {
        success: false,
        message: 'കണക്ഷൻ പരാജയപ്പെട്ടു. IP, Port അല്ലെങ്കിൽ Cable കണക്ഷൻ പരിശോധിക്കുക.',
        error: error.message || 'Connection Timeout',
      };
    } finally {
      // സോക്കറ്റ് ക്ലോസ് ചെയ്യുന്നു (മറ്റ് പ്രക്രിയകൾ ബ്ലോക്കാവാതിരിക്കാൻ)
      try {
        await zk.disconnect();
      } catch (e) {
        // ignore disconnect error
      }
    }
  }

  /**
   * 2. മെഷീനിൽ നിന്ന് ഹാജർ ലോഗുകൾ ഡൗൺലോഡ് ചെയ്ത് DB-യിൽ സേവ് ചെയ്യുക
   */
  static async syncAttendanceLogs(deviceId: string): Promise<SyncLogsResult> {
    const device = await prisma.biometricDevice.findUnique({
      where: { id: deviceId },
    });

    if (!device || !device.ipAddress) {
      throw new Error('ഡിവൈസ് വിവരങ്ങൾ കൃത്യമല്ല.');
    }

    const zk = new ZKLib(device.ipAddress, device.port || 4370, 10000, 4000);

    try {
      await prisma.biometricDevice.update({
        where: { id: deviceId },
        data: { status: DeviceStatus.SYNCING },
      });

      await zk.createSocket();

      // മുഴുവൻ ലോഗുകളും മെഷീനിൽ നിന്ന് റീഡ് ചെയ്യുന്നു
      const attendanceResponse = await zk.getAttendances();
      const rawLogs: any[] = attendanceResponse?.data || [];

      if (rawLogs.length === 0) {
        await prisma.biometricDevice.update({
          where: { id: deviceId },
          data: { status: DeviceStatus.ONLINE, lastSyncAt: new Date() },
        });

        return {
          success: true,
          totalFetched: 0,
          newLogsInserted: 0,
        };
      }

      // മുൻപ് സിങ്ക് ചെയ്ത ലോഗുകൾ ഒഴിവാക്കാൻ അവസാനം സിങ്ക് ചെയ്ത സമയം ഫിൽട്ടർ ചെയ്യുന്നു
      const lastSync = device.lastSyncAt ? new Date(device.lastSyncAt) : new Date(0);

      const newLogs = rawLogs.filter((log: any) => {
        const logDate = fromDeviceClock(new Date(log.recordTime || log.timestamp));
        return logDate > lastSync;
      });

      let insertedCount = 0;

      // കമ്പനിയിലെ ജീവനക്കാരുടെ മാപ്പിംഗിനായി ജീവനക്കാരെ എടുക്കുന്നു
      const employees = await prisma.employee.findMany({
        where: { companyId: device.companyId },
        select: { id: true, empCode: true },
      });

      const empCodeMap = new Map(employees.map((e) => [e.empCode, e.id]));

      // ലോഗുകൾ RawAttendanceLog ടേബിളിലേക്ക് സേവ് ചെയ്യുന്നു
      for (const log of newLogs) {
        const punchTime = fromDeviceClock(new Date(log.recordTime || log.timestamp));
        const deviceUserId = String(log.deviceUserId || log.id);
        const mappedEmployeeId = empCodeMap.get(deviceUserId) || null;

        // ZKTeco Punch State: 0 = Check In, 1 = Check Out, 4 = Overtime In, 5 = Overtime Out
        const punchType = this.resolvePunchType(log.state ?? log.punch);

        await prisma.rawAttendanceLog.create({
          data: {
            deviceId: device.id,
            deviceUserId: deviceUserId,
            employeeId: mappedEmployeeId,
            timestamp: punchTime,
            punchType: punchType,
            isProcessed: false,
          },
        });

        insertedCount++;
      }

      // ഡിവൈസിന്റെ അവസാന സിങ്ക് സമയം അപ്ഡേറ്റ് অফিসে ചെയ്യുന്നു
      await prisma.biometricDevice.update({
        where: { id: deviceId },
        data: {
          status: DeviceStatus.ONLINE,
          lastSyncAt: new Date(),
          lastHeartbeat: new Date(),
        },
      });
      
      // TRIGGER BACKGROUND PROCESSING
      const { PunchProcessorService } = await import('./punch-processor.service');
      PunchProcessorService.processRawLogs(device.companyId).catch(console.error);

      return {
        success: true,
        totalFetched: rawLogs.length,
        newLogsInserted: insertedCount,
        lastSyncedTimestamp: new Date(),
      };
    } catch (error: any) {
      await prisma.biometricDevice.update({
        where: { id: deviceId },
        data: { status: DeviceStatus.ERROR },
      });

      return {
        success: false,
        totalFetched: 0,
        newLogsInserted: 0,
        error: error.message || 'Failed to sync logs from device',
      };
    } finally {
      try {
        await zk.disconnect();
      } catch (e) {
        // ignore
      }
    }
  }

  /**
   * ZKTeco State കോഡുകളെ HRMS Punch Type-ലേക്ക് മാറ്റുന്നു
   */
  private static resolvePunchType(state: number | undefined): string {
    switch (state) {
      case 0:
        return 'CHECK_IN';
      case 1:
        return 'CHECK_OUT';
      case 2:
        return 'BREAK_OUT';
      case 3:
        return 'BREAK_IN';
      case 4:
        return 'OT_IN';
      case 5:
        return 'OT_OUT';
      default:
        return 'CHECK_IN';
    }
  }
}
