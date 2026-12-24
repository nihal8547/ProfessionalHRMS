import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { parsePaginationParams, buildPaginationMeta } from '../utils/query-builder';

export class ExpenseService {
  public static async getExpenses(companyId: string, query?: any) {
    const { page, limit, skip, take } = parsePaginationParams(query);
    const search = query?.search?.trim();
    const status = query?.status?.trim();
    const category = query?.category?.trim();

    const where: any = {
      employee: { companyId }
    };

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (category && category !== 'ALL') {
      where.category = category;
    }

    if (search) {
      where.employee = {
        companyId,
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { empCode: { contains: search, mode: 'insensitive' } }
        ]
      };
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [
      total,
      expenses,
      pendingCount,
      approvedTotalAgg,
      reimbursedMtdAgg,
      rejectedCount,
      allClaimsCount
    ] = await Promise.all([
      prisma.expenseClaim.count({ where }),
      prisma.expenseClaim.findMany({
        where,
        include: {
          employee: { select: { firstName: true, lastName: true, empCode: true, department: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      prisma.expenseClaim.count({
        where: { employee: { companyId }, status: 'PENDING_APPROVAL' }
      }),
      prisma.expenseClaim.aggregate({
        where: { employee: { companyId }, status: 'APPROVED' },
        _sum: { amount: true }
      }),
      prisma.expenseClaim.aggregate({
        where: {
          employee: { companyId },
          status: 'PAID',
          createdAt: { gte: startOfMonth }
        },
        _sum: { amount: true }
      }),
      prisma.expenseClaim.count({
        where: { employee: { companyId }, status: 'REJECTED' }
      }),
      prisma.expenseClaim.count({
        where: { employee: { companyId } }
      })
    ]);

    const rejectionRate = allClaimsCount > 0 ? (rejectedCount / allClaimsCount) * 100 : 0;

    const metrics = {
      pendingCount,
      approvedTotal: Number(approvedTotalAgg._sum.amount || 0),
      reimbursedMTD: Number(reimbursedMtdAgg._sum.amount || 0),
      rejectionRate: Number(rejectionRate.toFixed(1))
    };

    return {
      data: expenses,
      pagination: buildPaginationMeta(total, page, limit),
      metrics
    };
  }

  public static async submitExpense(companyId: string, data: any) {
    const { employeeId, category, amount, description, claimDate } = data;

    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, companyId }
    });

    if (!employee) {
      throw new AppError('Employee not found or does not belong to your company', 404);
    }

    const expense = await prisma.expenseClaim.create({
      data: {
        employeeId,
        category,
        amount: Number(amount),
        description,
        claimDate: new Date(claimDate),
        status: 'PENDING_APPROVAL',
        receiptUrl: null // Could add file upload later
      }
    });

    return expense;
  }

  public static async updateExpense(companyId: string, id: string, data: any) {
    const expense = await prisma.expenseClaim.findFirst({
      where: { id, employee: { companyId } }
    });
    if (!expense) throw new AppError('Expense claim not found', 404);

    const updateData: any = {};
    if (data.category) updateData.category = data.category;
    if (data.amount !== undefined) updateData.amount = Number(data.amount);
    if (data.description !== undefined) updateData.description = data.description;
    if (data.claimDate) updateData.claimDate = new Date(data.claimDate);
    if (data.status) updateData.status = data.status;

    return prisma.expenseClaim.update({
      where: { id },
      data: updateData
    });
  }

  public static async deleteExpense(companyId: string, id: string) {
    const expense = await prisma.expenseClaim.findFirst({
      where: { id, employee: { companyId } }
    });
    if (!expense) throw new AppError('Expense claim not found', 404);

    return prisma.expenseClaim.delete({ where: { id } });
  }
}
