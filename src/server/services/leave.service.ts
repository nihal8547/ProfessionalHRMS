import { prisma } from '../lib/prisma';
import { PrismaClient, Prisma } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class LeaveService {
  public static async getLeaves(companyId: string, query: any) {
    const { status, employeeId, startDate, endDate, page = 1, limit = 10 } = query;

    const where: Prisma.LeaveRequestWhereInput = {
      employee: { companyId }
    };

    if (status) where.status = status;
    if (employeeId) where.employeeId = employeeId;
    if (startDate && endDate) {
      where.startDate = { gte: new Date(startDate) };
      where.endDate = { lte: new Date(endDate) };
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

  public static async applyLeave(companyId: string, userId: string, data: any) {
    const { leaveType, startDate, endDate, reason, attachmentUrl, employeeId } = data;

    // Use provided employeeId or fallback to the logged-in user's employee profile
    let targetEmployeeId = employeeId;
    if (!targetEmployeeId) {
      const employee = await prisma.employee.findUnique({
        where: { userId }
      });
      if (!employee) throw new AppError('Employee profile not found', 404);
      targetEmployeeId = employee.id;
    }

    // Verify the target employee belongs to the company
    const employee = await prisma.employee.findFirst({
      where: { id: targetEmployeeId, companyId }
    });

    if (!employee) {
      throw new AppError('Target employee not found or does not belong to your company', 404);
    }

    // Calculate days requested
    const start = new Date(startDate);
    const end = new Date(endDate);
    // Rough calculation (ideally exclude weekends/holidays based on logic)
    const daysRequested = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;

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

    return leaveRequest;
  }

  public static async updateStatus(companyId: string, id: string, status: any, comment?: string, adminId?: string) {
    const leave = await prisma.leaveRequest.findFirst({
      where: { id, employee: { companyId } }
    });

    if (!leave) throw new AppError('Leave request not found', 404);

    return prisma.leaveRequest.update({
      where: { id },
      data: { 
        status,
        approvedBy: status === 'APPROVED' ? adminId : undefined,
        // If we had a comment field we would update it here, but Prisma schema might not have it.
        // Assuming we just update the status for now.
      }
    });
  }
}
