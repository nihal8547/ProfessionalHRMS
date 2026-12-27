import { prisma } from '../../lib/prisma';
import { qatarDay } from '../../lib/qatar-time';
import { PrismaClient } from '@prisma/client';
import { AttendanceService } from '../attendance.service';
import { AppError } from '../../middlewares/error.middleware';



export class PunchProcessorService {
  /**
   * Processes raw logs into structured daily attendance records.
   * Finds matching Employee via empCode.
   */
  public static async processRawLogs(companyId: string) {
    // 1. Fetch unprocessed logs for this company
    const unprocessedLogs = await prisma.rawAttendanceLog.findMany({
      where: {
        isProcessed: false,
        device: { companyId }
      },
      orderBy: { timestamp: 'asc' },
      include: { device: true }
    });

    if (unprocessedLogs.length === 0) return 0;

    // Group logs by employee and date
    // Format: { [empCode]: { '2024-05-10': [log1, log2] } }
    const groupedLogs: Record<string, Record<string, any[]>> = {};

    for (const log of unprocessedLogs) {
      // Assuming deviceUserId matches empCode
      const empCode = log.deviceUserId;
      const dateStr = qatarDay(log.timestamp).toISOString().split('T')[0];

      if (!groupedLogs[empCode]) groupedLogs[empCode] = {};
      if (!groupedLogs[empCode][dateStr]) groupedLogs[empCode][dateStr] = [];
      
      groupedLogs[empCode][dateStr].push(log);
    }

    let processedCount = 0;

    // Process each employee's daily logs
    for (const empCode of Object.keys(groupedLogs)) {
      // Find employee in this company
      const employee = await prisma.employee.findFirst({
        where: { empCode, companyId }
      });

      if (!employee) continue; // Employee not found, can't process yet

      for (const dateStr of Object.keys(groupedLogs[empCode])) {
        const logs = groupedLogs[empCode][dateStr];
        
        // Find earliest Check-In and latest Check-Out
        let checkInLog = null;
        let checkOutLog = null;

        for (const log of logs) {
          if (log.punchType === 'CHECK_IN') {
            if (!checkInLog || log.timestamp < checkInLog.timestamp) {
              checkInLog = log;
            }
          } else if (log.punchType === 'CHECK_OUT') {
            if (!checkOutLog || log.timestamp > checkOutLog.timestamp) {
              checkOutLog = log;
            }
          }
        }

        // If no explicit CHECK_IN/OUT, just take first and last punch
        if (!checkInLog && logs.length > 0) checkInLog = logs[0];
        if (!checkOutLog && logs.length > 1) checkOutLog = logs[logs.length - 1];

        // Process AttendanceRecord
        if (checkInLog || checkOutLog) {
          const dateObj = new Date(dateStr);
          
          const checkInTime = checkInLog?.timestamp || null;
          const checkOutTime = checkOutLog?.timestamp || null;

          // Use AttendanceService to log attendance and compute hours
          if (checkInTime || checkOutTime) {
            await AttendanceService.logAttendance(employee.companyId, employee.id, {
              date: dateObj,
              checkIn: checkInTime,
              checkOut: checkOutTime
            });
          }
        }

        // Mark logs as processed and link employeeId
        const logIds = logs.map(l => l.id);
        await prisma.rawAttendanceLog.updateMany({
          where: { id: { in: logIds } },
          data: { isProcessed: true, employeeId: employee.id }
        });
        
        processedCount += logs.length;
      }
    }

    return processedCount;
  }
}
