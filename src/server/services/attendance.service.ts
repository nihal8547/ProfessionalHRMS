import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { differenceInMinutes, endOfMonth, isFriday } from 'date-fns';
import { parsePaginationParams, buildPaginationMeta } from '../utils/query-builder';



export class AttendanceService {
  /**
   * Helper: Calculate Overtime Pay based on Qatar Labor Law
   * @param basicSalary Employee's basic monthly salary
   * @param overtimeHours Number of overtime hours worked
   * @param isNightOrHoliday If true, use 150% rate. Otherwise use 125% rate.
   * @returns Calculated overtime pay
   */
  public static calculateOvertimePay(basicSalary: number, overtimeHours: number, isNightOrHoliday: boolean): number {
    if (overtimeHours <= 0) return 0;
    
    // Hourly Basic Wage = (Basic / 30 days / 8 hours)
    const hourlyBasicWage = basicSalary / 30 / 8;
    const rateMultiplier = isNightOrHoliday ? 1.5 : 1.25;
    
    return Number((hourlyBasicWage * rateMultiplier * overtimeHours).toFixed(2));
  }

  public static async syncBiometricData(companyId: string, records: any[]) {
    const results = [];

    for (const record of records) {
      const employee = await prisma.employee.findFirst({
        where: { empCode: record.empCode, companyId }
      });

      if (!employee) {
        results.push({ empCode: record.empCode, status: 'Failed', reason: 'Employee not found' });
        continue;
      }

      await this.logAttendance(companyId, employee.id, {
        date: new Date(record.date),
        checkIn: new Date(record.checkIn),
        checkOut: record.checkOut ? new Date(record.checkOut) : undefined,
        isRamadan: record.isRamadan || false,
        isHoliday: record.isHoliday || false
      });

      results.push({ empCode: record.empCode, status: 'Success' });
    }

    return results;
  }

  public static async logAttendance(companyId: string, employeeId: string, data: any) {
    const employee = await prisma.employee.findFirst({ where: { id: employeeId, companyId } });
    if (!employee) throw new AppError('Employee not found', 404);

    const checkIn = new Date(data.checkIn);
    const checkOut = data.checkOut ? new Date(data.checkOut) : undefined;
    const isRamadan = data.isRamadan || false;
    const isHoliday = data.isHoliday || isFriday(checkIn);

    let regularHours = 0;
    let overtimeHours = 0;

    if (checkOut) {
      const totalMinutes = differenceInMinutes(checkOut, checkIn);
      const totalHours = totalMinutes / 60;

      const standardDailyHours = isRamadan ? 6 : 8;

      if (totalHours <= standardDailyHours) {
        regularHours = totalHours;
      } else {
        regularHours = standardDailyHours;
        overtimeHours = totalHours - standardDailyHours;
      }
    }

    const date = new Date(data.date);
    date.setUTCHours(0,0,0,0);

    return prisma.attendanceRecord.upsert({
      where: { employeeId_date: { employeeId, date } },
      update: {
        checkIn,
        checkOut,
        regularHours,
        overtimeHours,
        isRamadan,
        isHoliday
      },
      create: {
        employeeId,
        date,
        checkIn,
        checkOut,
        regularHours,
        overtimeHours,
        isRamadan,
        isHoliday
      }
    });
  }

  public static async getDailyAttendance(companyId: string, queryOrDate: any) {
    const isQueryObj = typeof queryOrDate === 'object' && queryOrDate !== null;
    const dateStr = isQueryObj ? queryOrDate.date : queryOrDate;
    const date = new Date(dateStr);
    date.setUTCHours(0, 0, 0, 0);

    const { page, limit, skip, take } = isQueryObj ? parsePaginationParams(queryOrDate, 50) : { page: 1, limit: 100, skip: 0, take: 100 };
    const search = isQueryObj ? queryOrDate?.search?.trim() : undefined;
    const department = isQueryObj ? queryOrDate?.department?.trim() : undefined;

    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const empScope = isSuper ? {} : { companyId };

    const where: any = {
      date,
      employee: { ...empScope }
    };

    if (department && department !== 'ALL') {
      where.employee.department = department;
    }

    if (search) {
      where.employee.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { empCode: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [totalScheduled, allDailyRecords, totalMatching, paginatedRecords] = await Promise.all([
      prisma.employee.count({ where: { ...empScope, status: 'ACTIVE' } }),
      prisma.attendanceRecord.findMany({
        where: { date, employee: empScope },
        select: { checkIn: true, checkOut: true, overtimeHours: true }
      }),
      prisma.attendanceRecord.count({ where }),
      prisma.attendanceRecord.findMany({
        where,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              empCode: true,
              department: true
            }
          }
        },
        orderBy: { checkIn: 'asc' },
        skip,
        take
      })
    ]);

    let onTime = 0;
    let late = 0;
    let totalOvertimeHours = 0;
    const presentCount = allDailyRecords.filter(r => r.checkIn).length;

    for (const rec of allDailyRecords) {
      if (rec.checkIn) {
        const checkInHour = rec.checkIn.getUTCHours();
        const checkInMinute = rec.checkIn.getUTCMinutes();
        const isLate = checkInHour > 8 || (checkInHour === 8 && checkInMinute > 15);
        if (isLate) {
          late++;
        } else {
          onTime++;
        }
      }
      totalOvertimeHours += Number(rec.overtimeHours) || 0;
    }

    const absent = Math.max(0, totalScheduled - presentCount);

    const metrics = {
      onTime,
      late,
      absent,
      presentCount,
      totalScheduled,
      overtimeHours: Number(totalOvertimeHours.toFixed(2))
    };

    return {
      records: paginatedRecords,
      pagination: buildPaginationMeta(totalMatching, page, limit),
      metrics
    };
  }

  public static async getMonthlySummary(companyId: string, employeeId: string, month: number, year: number) {
    const employee = await prisma.employee.findFirst({ where: { id: employeeId, companyId } });
    if (!employee) throw new AppError('Employee not found', 404);

    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = endOfMonth(startDate);

    const records = await prisma.attendanceRecord.findMany({
      where: {
        employeeId,
        date: { gte: startDate, lte: endDate }
      }
    });

    let totalRegularHours = 0;
    let totalOvertimeHours = 0;
    let totalOvertimePay = 0;
    let lateDays = 0;

    const basicSalary = Number(employee.basicSalary);

    for (const record of records) {
      totalRegularHours += Number(record.regularHours);
      totalOvertimeHours += Number(record.overtimeHours);

      // Simple late detection: Check-in after 08:15 AM
      if (record.checkIn) {
        const checkInHour = record.checkIn.getUTCHours();
        const checkInMinute = record.checkIn.getUTCMinutes();
        if (checkInHour > 8 || (checkInHour === 8 && checkInMinute > 15)) {
          lateDays++;
        }
      }

      // Calculate Overtime Pay per day
      if (Number(record.overtimeHours) > 0) {
        const isNightOrHoliday = record.isHoliday || isFriday(record.date); 
        totalOvertimePay += this.calculateOvertimePay(basicSalary, Number(record.overtimeHours), isNightOrHoliday);
      }
    }

    return {
      employeeId,
      month,
      year,
      totalRegularHours: totalRegularHours.toFixed(2),
      totalOvertimeHours: totalOvertimeHours.toFixed(2),
      totalOvertimePay: totalOvertimePay.toFixed(2),
      lateDays,
      records
    };
  }
}
