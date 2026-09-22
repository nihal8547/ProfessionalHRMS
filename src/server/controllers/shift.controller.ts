import { prisma } from '../lib/prisma';
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

import { AppError } from '../middlewares/error.middleware';

export class ShiftController {
  static async getShifts(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const shifts = await prisma.shift.findMany({
        where: { companyId },
        orderBy: { startTime: 'asc' }
      });
      
      res.json(shifts);
    } catch (error) {
      console.error('Error fetching shifts:', error);
      res.status(500).json({ error: 'Failed to fetch shifts' });
    }
  }

  static async createShift(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const { name, startTime, endTime, splitStartTime, splitEndTime, colorCode, isRamadan, isOutdoor } = req.body;

      if (!name || !startTime || !endTime) {
        throw new AppError('Name, start time, and end time are required', 400);
      }

      const shift = await prisma.shift.create({
        data: {
          companyId,
          name,
          startTime,
          endTime,
          splitStartTime: splitStartTime || null,
          splitEndTime: splitEndTime || null,
          colorCode,
          isRamadan: isRamadan || false,
          isOutdoor: isOutdoor || false
        }
      });

      res.status(201).json(shift);
    } catch (error) {
      console.error('Error creating shift:', error);
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: error.message });
      } else {
        res.status(500).json({ error: 'Failed to create shift' });
      }
    }
  }

  static async updateShift(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const { name, startTime, endTime, splitStartTime, splitEndTime, colorCode, isRamadan, isOutdoor } = req.body;

      const shift = await prisma.shift.findFirst({
        where: { id, companyId }
      });
      if (!shift) {
        throw new AppError('Shift not found', 404);
      }

      const updatedShift = await prisma.shift.update({
        where: { id },
        data: {
          name,
          startTime,
          endTime,
          splitStartTime: splitStartTime || null,
          splitEndTime: splitEndTime || null,
          colorCode,
          isRamadan: isRamadan || false,
          isOutdoor: isOutdoor || false
        }
      });

      res.status(200).json(updatedShift);
    } catch (error) {
      console.error('Error updating shift:', error);
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: error.message });
      } else {
        res.status(500).json({ error: 'Failed to update shift' });
      }
    }
  }

  static async deleteShift(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;

      const shift = await prisma.shift.findFirst({
        where: { id, companyId }
      });
      if (!shift) {
        throw new AppError('Shift not found', 404);
      }

      await prisma.shift.delete({
        where: { id }
      });

      res.status(200).json({ success: true, message: 'Shift deleted successfully' });
    } catch (error) {
      console.error('Error deleting shift:', error);
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: error.message });
      } else {
        res.status(500).json({ error: 'Failed to delete shift' });
      }
    }
  }
}
