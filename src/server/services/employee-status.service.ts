import { qatarDay } from '../lib/qatar-time';
import { prisma } from '../lib/prisma';
import { Prisma, PrismaClient } from '@prisma/client';
import { startOfDay, endOfDay, addDays } from 'date-fns';



export interface LiveEmployeeStatus {
  code: string;
  label: string;
  tone: 'rose' | 'amber' | 'slate' | 'emerald' | 'sky' | 'purple';
  isQidExpired: boolean;
  isQidExpiring: boolean;
}

export class EmployeeStatusService {
  public static async resolveLiveEmployeeStatuses(companyId: string, employeeIds: string[]): Promise<Record<string, LiveEmployeeStatus>> {
    const today = new Date();
    const todayStart = startOfDay(today);
    const todayEnd = endOfDay(today);
    const thirtyDaysFromNow = addDays(today, 30);

    const statuses: Record<string, LiveEmployeeStatus> = {};

    // 1. Fetch base employee data (to check if TERMINATED/RESIGNED)
    const whereClause: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId)
      ? { id: { in: employeeIds } }
      : { id: { in: employeeIds }, companyId };

    const employees = await prisma.employee.findMany({
      where: whereClause,
      select: { id: true, status: true }
    });

    // 2. Fetch Active Leaves for today
    const leaves = await prisma.leaveRequest.findMany({
      where: {
        employeeId: { in: employeeIds },
        status: 'APPROVED',
        startDate: { lte: todayEnd },
        endDate: { gte: todayStart },
      }
    });
    const onLeaveSet = new Set(leaves.map(l => l.employeeId));

    // 3. Fetch Today's Shift Assignments
    const shiftAssignments = await prisma.shiftAssignment.findMany({
      where: {
        employeeId: { in: employeeIds },
        date: { gte: todayStart, lte: todayEnd },
      },
      include: { shift: true }
    });
    const shiftMap = new Map();
    for (const sa of shiftAssignments) {
      shiftMap.set(sa.employeeId, sa);
    }

    // 4. Fetch Today's Attendance Records
    const attendanceRecords = await prisma.attendanceRecord.findMany({
      where: {
        employeeId: { in: employeeIds },
        date: qatarDay(),
      }
    });
    const attendanceMap = new Map();
    for (const ar of attendanceRecords) {
      attendanceMap.set(ar.employeeId, ar);
    }

    // 5. Fetch QID Documents
    const qidDocs = await prisma.employeeDocument.findMany({
      where: {
        employeeId: { in: employeeIds },
        docType: 'QID',
      }
    });
    const qidMap = new Map();
    for (const doc of qidDocs) {
      qidMap.set(doc.employeeId, doc);
    }

    // Resolve Hierarchy for each employee
    for (const emp of employees) {
      const isTerminated = emp.status === 'TERMINATED' || emp.status === 'RESIGNED';
      const isOnLeave = onLeaveSet.has(emp.id);
      const shiftAssignment = shiftMap.get(emp.id);
      const attendance = attendanceMap.get(emp.id);
      const qidDoc = qidMap.get(emp.id);

      const isQidExpired = qidDoc ? qidDoc.expiryDate < todayStart : false;
      const isQidExpiring = qidDoc ? (qidDoc.expiryDate >= todayStart && qidDoc.expiryDate <= thirtyDaysFromNow) : false;

      let code = 'ACTIVE';
      let label = 'Active';
      let tone: LiveEmployeeStatus['tone'] = 'emerald';

      if (isTerminated) {
        code = 'TERMINATED';
        label = 'Terminated / Inactive';
        tone = 'rose';
      } else if (isOnLeave) {
        code = 'ON_LEAVE';
        label = 'On Leave';
        tone = 'amber';
      } else if (shiftAssignment?.isOffDay || shiftAssignment?.shift?.code === 'OFF' || (!shiftAssignment && today.getDay() === 5)) {
        // Fallback: If no shift assignment and it's Friday, assume Weekly Off
        code = 'WEEKLY_OFF';
        label = 'Weekly Off';
        tone = 'slate';
      } else if (attendance?.checkIn && !attendance?.checkOut) {
        code = 'ON_DUTY';
        label = 'On Duty (Clocked In)';
        tone = 'emerald';
      } else if (attendance?.checkIn && attendance?.checkOut) {
        code = 'COMPLETED_SHIFT';
        label = 'Shift Completed';
        tone = 'sky';
      } else if (shiftAssignment && shiftAssignment.shift) {
        // Scheduled but no punch
        const [hours, minutes] = shiftAssignment.shift.startTime.split(':').map(Number);
        const shiftStartDate = new Date(today);
        shiftStartDate.setHours(hours, minutes, 0, 0);
        const gracePeriodEnd = addDays(shiftStartDate, 0);
        gracePeriodEnd.setHours(gracePeriodEnd.getHours() + 2); // 2 hours grace period

        if (today > gracePeriodEnd && !attendance?.checkIn) {
          code = 'ABSENT';
          label = 'Absent Today';
          tone = 'rose';
        } else {
          code = 'SCHEDULED';
          label = 'Shift Scheduled';
          tone = 'purple';
        }
      }

      statuses[emp.id] = { code, label, tone, isQidExpired, isQidExpiring };
    }

    return statuses;
  }
}
