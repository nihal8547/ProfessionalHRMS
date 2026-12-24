import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { LeaveBalanceService } from './leave-balance.service';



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

  public static async getMyProfile(userId: string) {
    const employee = await prisma.employee.findFirst({
      where: { userId },
      include: {
        company: {
          select: {
            id: true,
            nameEn: true,
            nameAr: true,
            crNumber: true,
            molId: true,
            logoUrl: true
          }
        },
        documents: {
          orderBy: { createdAt: 'desc' }
        },
        user: {
          select: {
            id: true,
            email: true,
            role: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    if (!employee) {
      // Fallback for admin or corporate user
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { company: true, role: true }
      });

      if (!user) {
        throw new AppError('User profile not found.', 404);
      }

      return {
        id: user.id,
        empCode: 'ADM-' + user.id.slice(0, 4).toUpperCase(),
        firstName: (user as any).name?.split(' ')[0] || user.email.split('@')[0],
        lastName: (user as any).name?.split(' ').slice(1).join(' ') || '',
        qidNumber: user.company?.crNumber || 'N/A',
        passportNumber: 'N/A',
        nationality: 'Qatar',
        department: user.company?.nameEn || 'Corporate Management',
        designation: user.role?.name || 'Administrator',
        phone: null,
        joinDate: user.createdAt,
        probationPeriod: 0,
        basicSalary: 0,
        housingAllowance: 0,
        transportAllowance: 0,
        otherAllowances: 0,
        bankName: null,
        bankIban: null,
        profileImageUrl: null,
        status: 'ACTIVE',
        employeeCategory: 'Executive',
        company: user.company,
        documents: [],
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        },
        isVirtualProfile: true
      };
    }

    return employee;
  }

  public static async updateMyProfile(userId: string, data: { phone?: string; bankName?: string; bankIban?: string; profileImageUrl?: string }) {
    const employee = await prisma.employee.findFirst({
      where: { userId }
    });

    if (!employee) {
      throw new AppError('Employee record not linked to this account.', 404);
    }

    const updateData: any = {};
    if (data.phone !== undefined) updateData.phone = data.phone?.trim() || null;
    if (data.bankName !== undefined) updateData.bankName = data.bankName?.trim() || null;
    if (data.bankIban !== undefined) {
      const cleanIban = data.bankIban ? data.bankIban.replace(/\s+/g, '').toUpperCase() : null;
      if (cleanIban && !cleanIban.startsWith('QA')) {
        throw new AppError('Qatar IBAN must start with QA (e.g. QA58QNBA...)', 400);
      }
      updateData.bankIban = cleanIban;
    }
    if (data.profileImageUrl !== undefined) updateData.profileImageUrl = data.profileImageUrl;

    const updated = await prisma.employee.update({
      where: { id: employee.id },
      data: updateData,
      include: {
        company: {
          select: {
            id: true,
            nameEn: true,
            nameAr: true,
            crNumber: true,
            molId: true,
            logoUrl: true
          }
        },
        documents: {
          orderBy: { createdAt: 'desc' }
        },
        user: {
          select: {
            id: true,
            email: true,
            role: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    return updated;
  }

  public static async getDashboardMetrics(userId: string) {
    const employee = await prisma.employee.findFirst({
      where: { userId }
    });
    
    if (!employee) {
      // Check user or super admin for executive fallback dashboard
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { company: true, role: true }
      });

      if (!user) {
        const superAdmin = await (prisma as any).superAdmin?.findUnique({ where: { id: userId } });
        if (superAdmin) {
          return {
            profile: {
              firstName: superAdmin.name?.split(' ')[0] || 'Super',
              lastName: superAdmin.name?.split(' ').slice(1).join(' ') || 'Admin',
              designation: 'Platform Super Administrator',
              department: 'Executive Governance',
              empCode: 'DIR-001',
              qidNumber: 'N/A',
              phone: 'N/A'
            },
            leaveBalance: { total: 30, used: 0, remaining: 30 },
            pendingRequests: 0,
            upcomingShifts: []
          };
        }
        throw new AppError('User profile not found.', 404);
      }

      return {
        profile: {
          firstName: (user as any).name?.split(' ')[0] || user.email.split('@')[0],
          lastName: (user as any).name?.split(' ').slice(1).join(' ') || '',
          designation: user.role?.name || 'Administrator',
          department: user.company?.nameEn || 'Corporate Management',
          empCode: 'ADM-' + user.id.slice(0, 4).toUpperCase(),
          qidNumber: user.company?.crNumber || 'N/A',
          phone: 'N/A'
        },
        leaveBalance: { total: 30, used: 0, remaining: 30 },
        pendingRequests: 0,
        upcomingShifts: []
      };
    }

    // Get leave balance via unified calculation
    const balanceInfo = await LeaveBalanceService.getEmployeeBalance(employee.id);
    const totalLeaveEntitlement = balanceInfo.totalEntitledLeaves;
    const usedLeaveDays = balanceInfo.usedLeaves;
    const remainingLeaves = balanceInfo.balanceLeaves;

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
        batch: true,
        employee: true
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

  public static async getTodayAttendance(userId: string) {
    const employee = await this.getEmployeeByUserId(userId);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const record = await prisma.attendanceRecord.findUnique({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: today
        }
      }
    });

    return {
      employee,
      record,
      status: !record ? 'NOT_CLOCKED_IN' : record.checkOut ? 'CLOCKED_OUT' : 'CLOCKED_IN'
    };
  }

  public static async punchAttendance(userId: string, data?: { notes?: string }) {
    const employee = await this.getEmployeeByUserId(userId);
    const now = new Date();
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const existing = await prisma.attendanceRecord.findUnique({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: today
        }
      }
    });

    if (!existing) {
      // Clock in
      const record = await prisma.attendanceRecord.create({
        data: {
          employeeId: employee.id,
          date: today,
          checkIn: now,
          regularHours: 0,
          overtimeHours: 0
        }
      });
      return { action: 'CLOCK_IN', record, message: `Clocked in successfully at ${now.toLocaleTimeString()}` };
    } else if (!existing.checkOut) {
      // Clock out
      const checkInTime = existing.checkIn || now;
      const diffMinutes = Math.max(0, (now.getTime() - checkInTime.getTime()) / (1000 * 60));
      const hoursWorked = Number((diffMinutes / 60).toFixed(2));
      const regularHours = Math.min(hoursWorked, 8);
      const overtimeHours = Math.max(0, Number((hoursWorked - 8).toFixed(2)));

      const record = await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          checkOut: now,
          regularHours,
          overtimeHours
        }
      });
      return { action: 'CLOCK_OUT', record, message: `Clocked out successfully at ${now.toLocaleTimeString()}` };
    } else {
      // Update checkOut time
      const checkInTime = existing.checkIn || now;
      const diffMinutes = Math.max(0, (now.getTime() - checkInTime.getTime()) / (1000 * 60));
      const hoursWorked = Number((diffMinutes / 60).toFixed(2));
      const regularHours = Math.min(hoursWorked, 8);
      const overtimeHours = Math.max(0, Number((hoursWorked - 8).toFixed(2)));

      const record = await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: {
          checkOut: now,
          regularHours,
          overtimeHours
        }
      });
      return { action: 'CLOCK_OUT_UPDATED', record, message: `Punch updated at ${now.toLocaleTimeString()}` };
    }
  }
}

