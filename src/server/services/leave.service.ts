import { prisma } from '../lib/prisma';
import { PrismaClient, Prisma } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { assertCanAskFor, assertCanChange, Login } from '../lib/access';
import { StaffNewsService } from './staff-news.service';
import { RealtimeService } from './realtime.service';



export class LeaveService {
  public static async getLeaves(companyId: string, query: any) {
    const { status, employeeId, startDate, endDate, search, page = 1, limit = 10 } = query;

    const where: Prisma.LeaveRequestWhereInput = {
      employee: { companyId }
    };

    if (status) where.status = status;
    if (employeeId) where.employeeId = employeeId;
    if (startDate && endDate) {
      where.startDate = { gte: new Date(startDate) };
      where.endDate = { lte: new Date(endDate) };
    }

    if (search && search.trim()) {
      const term = search.trim();
      where.employee = {
        companyId,
        OR: [
          { firstName: { contains: term, mode: 'insensitive' } },
          { lastName: { contains: term, mode: 'insensitive' } },
          { empCode: { contains: term, mode: 'insensitive' } }
        ]
      };
    }

    const leaves = await prisma.leaveRequest.findMany({
      where,
      include: {
        employee: {
          select: { firstName: true, lastName: true, empCode: true, department: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    });

    const total = await prisma.leaveRequest.count({ where });

    return { leaves, total, page: Number(page), limit: Number(limit) };
  }

  /**
   * Preview leave duration and Qatar Labor Law Article 82 sick leave salary deduction breakdown
   */
  public static async calculateLeavePreview(companyId: string, payload: any) {
    const { employeeId, leaveType, startDate, endDate, startHalfDay, endHalfDay } = payload;
    const start = new Date(startDate);
    const end = new Date(endDate);

    const diffMs = end.getTime() - start.getTime();
    const rawCalendarDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1;
    let daysRequested = Math.max(1, rawCalendarDays);

    if (daysRequested === 1) {
      if (startHalfDay || endHalfDay) {
        daysRequested = 0.5;
      }
    } else {
      if (startHalfDay) daysRequested -= 0.5;
      if (endHalfDay) daysRequested -= 0.5;
    }

    let sickLeaveBreakdown = null;

    if (leaveType === 'SICK' && employeeId) {
      const currentYearStart = new Date(start.getFullYear(), 0, 1);
      const currentYearEnd = new Date(start.getFullYear(), 11, 31, 23, 59, 59);

      const pastSickLeaves = await prisma.leaveRequest.findMany({
        where: {
          employeeId,
          leaveType: 'SICK',
          status: 'APPROVED',
          startDate: { gte: currentYearStart, lte: currentYearEnd }
        },
        select: { daysRequested: true }
      });

      const priorDaysUsed = pastSickLeaves.reduce((acc, curr) => acc + Number(curr.daysRequested || 0), 0);
      const totalNewDays = priorDaysUsed + daysRequested;

      // Qatar Labor Law Article 82:
      // First 2 weeks (14 days): 100% full pay
      // Next 4 weeks (28 days): 50% half pay
      // Next 6 weeks (42 days): 0% unpaid
      const fullPayLimit = 14;
      const halfPayLimit = 14 + 28; // 42
      const unpaidLimit = 42 + 42;  // 84

      let days100 = 0;
      let days50 = 0;
      let days0 = 0;

      for (let day = priorDaysUsed + 1; day <= totalNewDays; day += 0.5) {
        if (day <= fullPayLimit) {
          days100 += 0.5;
        } else if (day <= halfPayLimit) {
          days50 += 0.5;
        } else if (day <= unpaidLimit) {
          days0 += 0.5;
        } else {
          days0 += 0.5;
        }
      }

      sickLeaveBreakdown = {
        priorDaysUsed,
        daysRequested,
        days100,
        days50,
        days0,
        exceedsMaxSlab: totalNewDays > unpaidLimit
      };
    }

    return {
      daysRequested,
      sickLeaveBreakdown
    };
  }

  public static async applyLeave(companyId: string, login: Login, data: any) {
    const { leaveType, startDate, endDate, reason, attachmentUrl, employeeId } = data;

    // Use provided employeeId or fallback to the logged-in user's employee profile
    let targetEmployeeId = employeeId;
    if (!targetEmployeeId) {
      const employee = await prisma.employee.findUnique({
        where: { userId: login.id }
      });
      if (!employee) throw new AppError('Employee profile not found', 404);
      targetEmployeeId = employee.id;
    }

    await assertCanAskFor(login, [targetEmployeeId]);

    // Verify the target employee belongs to the company
    const employee = await prisma.employee.findFirst({
      where: { id: targetEmployeeId, companyId }
    });

    if (!employee) {
      throw new AppError('Target employee not found or does not belong to your company', 404);
    }

    // Calculate days requested (supports fractional half-day 0.5, 1.5, etc.)
    const start = new Date(startDate);
    const end = new Date(endDate);
    let daysRequested = data.daysRequested !== undefined && Number(data.daysRequested) > 0
      ? Number(data.daysRequested)
      : Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;

    const leaveRequest = await prisma.leaveRequest.create({
      data: {
        employeeId: targetEmployeeId,
        leaveType,
        startDate: start,
        endDate: end,
        daysRequested,
        reason,
        attachmentUrl,
        status: 'PENDING'
      }
    });

    RealtimeService.emitToCompany(companyId, 'leaves:updated', {
      action: 'CREATED',
      id: leaveRequest.id,
      employeeId: leaveRequest.employeeId,
      status: leaveRequest.status
    });
    StaffNewsService.webChanged(companyId, 'leaves');

    return leaveRequest;
  }

  public static async updateStatus(companyId: string, id: string, status: any, login: Login) {
    const leave = await prisma.leaveRequest.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { userId: true } } }
    });

    if (!leave) throw new AppError('Leave request not found', 404);
    await assertCanChange(login, leave, status);

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: { 
        status,
        approvedBy: status === 'APPROVED' ? login.id : undefined,
      }
    });

    RealtimeService.emitToCompany(companyId, 'leaves:updated', {
      action: 'STATUS_CHANGED',
      id: updated.id,
      status: updated.status
    });
    await StaffNewsService.requestAnswered('LEAVE', leave.status, updated);

    return updated;
  }

  public static async updateLeave(companyId: string, id: string, data: any, login: Login) {
    const leave = await prisma.leaveRequest.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { userId: true } } }
    });
    if (!leave) throw new AppError('Leave request not found', 404);
    await assertCanChange(login, leave, data.status);

    const updateData: any = {};
    if (data.leaveType) updateData.leaveType = data.leaveType;
    if (data.startDate) updateData.startDate = new Date(data.startDate);
    if (data.endDate) updateData.endDate = new Date(data.endDate);
    if (data.reason !== undefined) updateData.reason = data.reason;
    if (data.attachmentUrl !== undefined || data.attachmentBase64 !== undefined) {
      updateData.attachmentUrl = data.attachmentUrl || data.attachmentBase64 || null;
    }
    if (data.status) updateData.status = data.status;

    if (data.daysRequested !== undefined && Number(data.daysRequested) > 0) {
      updateData.daysRequested = Number(data.daysRequested);
    } else if (updateData.startDate && updateData.endDate) {
      updateData.daysRequested = Math.ceil((updateData.endDate.getTime() - updateData.startDate.getTime()) / (1000 * 3600 * 24)) + 1;
    }

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: updateData
    });

    RealtimeService.emitToCompany(companyId, 'leaves:updated', {
      action: 'UPDATED',
      id: updated.id,
      status: updated.status
    });
    await StaffNewsService.requestAnswered('LEAVE', leave.status, updated);

    return updated;
  }

  public static async deleteLeave(companyId: string, id: string, login: Login) {
    const leave = await prisma.leaveRequest.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { userId: true } } }
    });
    if (!leave) throw new AppError('Leave request not found', 404);
    await assertCanChange(login, leave);

    const deleted = await prisma.leaveRequest.delete({ where: { id } });

    RealtimeService.emitToCompany(companyId, 'leaves:updated', {
      action: 'DELETED',
      id
    });

    return deleted;
  }
}
