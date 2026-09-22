import { prisma } from '../lib/prisma';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { ZkTcpService } from '../services/devices/zk-tcp.service';
import { AppError } from '../middlewares/error.middleware';



export class DeviceController {
  public static async getDevices(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const devices = await prisma.biometricDevice.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' }
      });
      res.status(200).json({ success: true, data: devices });
    } catch (error) {
      next(error);
    }
  }

  public static async addDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const deviceData = { ...req.body, companyId };
      const device = await prisma.biometricDevice.create({ data: deviceData });
      res.status(201).json({ success: true, data: device });
    } catch (error) {
      next(error);
    }
  }

  public static async updateDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      
      const device = await prisma.biometricDevice.findFirst({ where: { id, companyId } });
      if (!device) throw new AppError('Device not found', 404);

      const updated = await prisma.biometricDevice.update({
        where: { id },
        data: req.body
      });
      res.status(200).json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;

      const device = await prisma.biometricDevice.findFirst({ where: { id, companyId } });
      if (!device) throw new AppError('Device not found', 404);

      await prisma.biometricDevice.delete({ where: { id } });
      res.status(200).json({ success: true, message: 'Device deleted' });
    } catch (error) {
      next(error);
    }
  }

  public static async testConnection(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await ZkTcpService.testConnection(id);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  public static async syncNow(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await ZkTcpService.syncAttendanceLogs(id);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  public static async getRawLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;

      const device = await prisma.biometricDevice.findFirst({ where: { id, companyId } });
      if (!device) throw new AppError('Device not found', 404);

      const logs = await prisma.rawAttendanceLog.findMany({
        where: { deviceId: id },
        orderBy: { timestamp: 'desc' },
        take: 100,
        include: { employee: { select: { firstName: true, lastName: true, empCode: true } } }
      });
      
      res.status(200).json({ success: true, data: logs });
    } catch (error) {
      next(error);
    }
  }
}
