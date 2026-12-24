import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';
import { differenceInMonths, differenceInDays, startOfDay } from 'date-fns';
import { AppError } from '../middlewares/error.middleware';

export class LeaveBalanceService {
  /**
   * Helper to compute unified leave balance for an employee object with leaveRequests included.
   */
  public static calculateBalanceForEmployee(emp: any, today: Date = new Date()) {
    const todayStart = startOfDay(today);
    const leaveRequests = emp.leaveRequests || [];

    // Filter approved leaves
    const approvedLeaves = leaveRequests.filter((req: any) => req.status === 'APPROVED');

    let totalEntitledLeaves: number;
    let balanceLeaves: number;
    let isManual = false;

    if (emp.customLeaveBalance !== null && emp.customLeaveBalance !== undefined) {
      isManual = true;
      const baseBalance = Number(emp.customLeaveBalance);
      const asOf = emp.leaveBalanceAsOf ? startOfDay(new Date(emp.leaveBalanceAsOf)) : startOfDay(new Date(emp.joinDate));

      // Deduct only leaves that started on or after the as-of baseline date and are up to today
      const usedSinceAsOf = approvedLeaves
        .filter((req: any) => req.leaveType === 'ANNUAL' && startOfDay(new Date(req.startDate)) >= asOf && startOfDay(new Date(req.startDate)) <= todayStart)
        .reduce((sum: number, req: any) => sum + Number(req.daysRequested), 0);

      balanceLeaves = Math.max(0, baseBalance - usedSinceAsOf);
      totalEntitledLeaves = baseBalance + usedSinceAsOf;
    } else {
      isManual = false;
      const monthsSinceJoined = Math.max(0, differenceInMonths(today, new Date(emp.joinDate)));
      const annualRate = Number(emp.annualLeaveDays || 30);
      totalEntitledLeaves = Math.max(0, monthsSinceJoined * (annualRate / 12));

      const usedAnnualLeaves = approvedLeaves
        .filter((req: any) => req.leaveType === 'ANNUAL' && startOfDay(new Date(req.startDate)) <= todayStart)
        .reduce((sum: number, req: any) => sum + Number(req.daysRequested), 0);

      balanceLeaves = Math.max(0, totalEntitledLeaves - usedAnnualLeaves);
    }

    // Total used annual leaves (all-time past & current)
    const usedLeaves = approvedLeaves
      .filter((req: any) => req.leaveType === 'ANNUAL' && startOfDay(new Date(req.startDate)) <= todayStart)
      .reduce((sum: number, req: any) => sum + Number(req.daysRequested), 0);

    // Total approved leaves across all types
    const totalApprovedLeaves = approvedLeaves
      .filter((req: any) => startOfDay(new Date(req.startDate)) <= todayStart)
      .reduce((sum: number, req: any) => sum + Number(req.daysRequested), 0);

    // Find next upcoming leave
    const futureLeaves = approvedLeaves
      .filter((req: any) => startOfDay(new Date(req.startDate)) > todayStart)
      .sort((a: any, b: any) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    let nextLeaveDay: Date | null = null;
    let daysToNextLeave: number | null = null;

    if (futureLeaves.length > 0) {
      nextLeaveDay = new Date(futureLeaves[0].startDate);
      daysToNextLeave = differenceInDays(nextLeaveDay, todayStart);
    }

    return {
      id: emp.id,
      firstName: emp.firstName,
      lastName: emp.lastName,
      empCode: emp.empCode,
      department: emp.department,
      joinDate: emp.joinDate,
      isManual,
      customLeaveBalance: emp.customLeaveBalance !== null && emp.customLeaveBalance !== undefined ? Number(emp.customLeaveBalance) : null,
      annualLeaveDays: Number(emp.annualLeaveDays || 30),
      leaveBalanceAsOf: emp.leaveBalanceAsOf,
      leaveBalanceRemarks: emp.leaveBalanceRemarks,
      totalEntitledLeaves: Number(totalEntitledLeaves.toFixed(2)),
      usedLeaves: Number(usedLeaves.toFixed(2)),
      totalApprovedLeaves: Number(totalApprovedLeaves.toFixed(2)),
      balanceLeaves: Number(balanceLeaves.toFixed(2)),
      nextLeaveDay,
      daysToNextLeave
    };
  }

  public static async getLeaveBalances(companyId: string) {
    const where: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId)
      ? { status: 'ACTIVE' }
      : { companyId, status: 'ACTIVE' };

    const employees = await prisma.employee.findMany({
      where,
      include: {
        leaveRequests: {
          where: {
            status: 'APPROVED'
          }
        }
      },
      orderBy: { firstName: 'asc' }
    });

    const today = new Date();
    return employees.map(emp => this.calculateBalanceForEmployee(emp, today));
  }

  public static async getEmployeeBalance(employeeId: string) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        leaveRequests: {
          where: {
            status: 'APPROVED'
          }
        }
      }
    });

    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    return this.calculateBalanceForEmployee(employee);
  }

  public static async updateEmployeeLeaveBalance(
    companyId: string,
    employeeId: string,
    payload: {
      leaveBalance?: number | null;
      annualLeaveDays?: number;
      asOfDate?: string | null;
      remarks?: string | null;
      isAuto?: boolean;
    }
  ) {
    const where: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId)
      ? { id: employeeId }
      : { id: employeeId, companyId };

    const employee = await prisma.employee.findFirst({ where });
    if (!employee) {
      throw new AppError('Employee not found or access denied', 404);
    }

    const updateData: Prisma.EmployeeUpdateInput = {};

    if (payload.isAuto || payload.leaveBalance === null) {
      updateData.customLeaveBalance = null;
      updateData.leaveBalanceAsOf = null;
      if (payload.remarks !== undefined) {
        updateData.leaveBalanceRemarks = payload.remarks || 'Reset to automatic calculation';
      }
      if (payload.annualLeaveDays !== undefined) {
        updateData.annualLeaveDays = Number(payload.annualLeaveDays);
      }
    } else {
      updateData.customLeaveBalance = Number(payload.leaveBalance);
      if (payload.annualLeaveDays !== undefined) {
        updateData.annualLeaveDays = Number(payload.annualLeaveDays);
      }
      updateData.leaveBalanceAsOf = payload.asOfDate ? new Date(payload.asOfDate) : new Date();
      if (payload.remarks !== undefined) {
        updateData.leaveBalanceRemarks = payload.remarks || null;
      }
    }

    await prisma.employee.update({
      where: { id: employeeId },
      data: updateData
    });

    return this.getEmployeeBalance(employeeId);
  }
}
