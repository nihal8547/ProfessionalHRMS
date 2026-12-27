import { prisma } from '../lib/prisma';
import { Request, Response } from 'express';

import { AppError } from '../middlewares/error.middleware';
import { addDays, parseISO } from 'date-fns';
import { ScheduleService } from '../services/schedule.service';

export class ScheduleController {
  static async getWeeklySchedule(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const { startDate } = req.query;

      if (!startDate || typeof startDate !== 'string') {
        throw new AppError('Valid startDate (YYYY-MM-DD) is required', 400);
      }

      // We expect the frontend to pass the Sunday of the week, but we can enforce it:
      const start = parseISO(startDate);
      const end = addDays(start, 6);

      // Get all employees for the company
      const employees = await prisma.employee.findMany({
        where: { companyId, status: 'ACTIVE' },
        select: { id: true, firstName: true, lastName: true, empCode: true, department: true }
      });

      // Get all assignments for this period
      const assignments = await prisma.shiftAssignment.findMany({
        where: {
          employee: { companyId },
          date: {
            gte: start,
            lte: end
          }
        },
        include: {
          shift: true
        }
      });

      // Also return the available shifts for the company so the frontend can populate dropdowns
      const shifts = await prisma.shift.findMany({
        where: { companyId },
        orderBy: { startTime: 'asc' }
      });

      res.json({ employees, assignments, shifts });
    } catch (error) {
      console.error('Error fetching weekly schedule:', error);
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ error: error.message });
      } else {
        res.status(500).json({ error: 'Failed to fetch schedule' });
      }
    }
  }

  static async bulkAssignShifts(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const { assignments } = req.body;
      // assignments: Array<{ employeeId, shiftId, date (YYYY-MM-DD), isOffDay }>

      if (!Array.isArray(assignments)) {
        throw new AppError('Assignments must be an array', 400);
      }

      await ScheduleService.assign(companyId, assignments);

      res.json({ success: true, message: 'Assignments saved successfully' });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message, error: error.message });
        return;
      }
      console.error('Error bulk assigning shifts:', error);
      res.status(500).json({ error: 'Failed to save assignments' });
    }
  }
}
