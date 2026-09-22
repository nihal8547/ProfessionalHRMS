import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class EssService {
  private static async getEmployeeByUserId(userId: string) {
    const employee = await prisma.employee.findFirst({
      where: { userId }
    });
    if (!employee) {
      throw new AppError('Employee profile not linked to this user account.', 404);
    }
    return employee;
  }

  public static async getDashboardMetrics(userId: string) {
    const employee = await this.getEmployeeByUserId(userId);
    
    // Get leave balance
    const approvedLeaves = await prisma.leaveRequest.findMany({
      where: { 
        employeeId: employee.id,
        status: 'APPROVED',
        startDate: {
          gte: new Date(new Date().getFullYear(), 0, 1) // This year
        }
      }
    });

    const usedLeaveDays = approvedLeaves.reduce((acc, leave) => acc + Number(leave.daysRequested), 0);
    const totalLeaveEntitlement = 30; // Standard Qatar 30 days
    const remainingLeaves = totalLeaveEntitlement - usedLeaveDays;

    // Get pending approvals count
    const pendingLeaves = await prisma.leaveRequest.count({
      where: { employeeId: employee.id, status: 'PENDING' }
    });

    // Get upcoming duty schedule
    const upcomingShifts = await prisma.shiftAssignment.findMany({
      where: {
        employeeId: employee.id,
        date: { gte: new Date() }
      },
      include: { shift: true },
      orderBy: { date: 'asc' },
      take: 5
    });

    return {
      profile: employee,
      leaveBalance: {
        total: totalLeaveEntitlement,
        used: usedLeaveDays,
        remaining: remainingLeaves
      },
      pendingRequests: pendingLeaves,
      upcomingShifts
    };
  }

  public static async getMyPayslips(userId: string) {
    const employee = await this.getEmployeeByUserId(userId);
    
    return prisma.payrollItem.findMany({
      where: { employeeId: employee.id },
      orderBy: { 
        batch: {
          month: 'desc'
        }
      },
      include: {
        batch: true
      }
    } as any);
  }

  public static async getMyLeaves(userId: string) {
    const employee = await this.getEmployeeByUserId(userId);
    
    return prisma.leaveRequest.findMany({
      where: { employeeId: employee.id },
      orderBy: { createdAt: 'desc' }
    });
  }

  public static async submitLeaveRequest(userId: string, data: any) {
    const employee = await this.getEmployeeByUserId(userId);
    
    return prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        leaveType: data.leaveType,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        daysRequested: data.daysRequested,
        reason: data.reason,
        status: 'PENDING'
      }
    });
  }

  public static async cancelLeaveRequest(userId: string, leaveId: string) {
    const employee = await this.getEmployeeByUserId(userId);
    
    const leave = await prisma.leaveRequest.findFirst({
      where: { id: leaveId, employeeId: employee.id }
    });

    if (!leave) {
      throw new AppError('Leave request not found', 404);
    }

    if (leave.status !== 'PENDING') {
      throw new AppError('Only pending leave requests can be cancelled', 400);
    }

    return prisma.leaveRequest.delete({
      where: { id: leaveId }
    });
  }
}
