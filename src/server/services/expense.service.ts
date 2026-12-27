import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { assertCanAskFor, assertCanChange, Login } from '../lib/access';
import { StaffNewsService } from './staff-news.service';
import { qatarDay } from '../lib/qatar-time';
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

  public static async submitExpense(companyId: string, data: any, login: Login) {
    const { employeeId, category, amount, description, claimDate, receiptUrl } = data;
    await assertCanAskFor(login, [employeeId]);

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
        claimDate: claimDate ? new Date(claimDate) : qatarDay(),
        status: 'PENDING_APPROVAL',
        receiptUrl: receiptUrl || null,
        receiptAttached: Boolean(receiptUrl)
      }
    });
    StaffNewsService.webChanged(companyId, 'expenses');

    return expense;
  }

  public static async updateExpense(companyId: string, id: string, data: any, login: Login) {
    const expense = await prisma.expenseClaim.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { userId: true } } }
    });
    if (!expense) throw new AppError('Expense claim not found', 404);
    await assertCanChange(login, expense, data.status);

    const updateData: any = {};
    if (data.category) updateData.category = data.category;
    if (data.amount !== undefined) updateData.amount = Number(data.amount);
    if (data.description !== undefined) updateData.description = data.description;
    if (data.claimDate) updateData.claimDate = new Date(data.claimDate);
    if (data.status) updateData.status = data.status;

    const updated = await prisma.expenseClaim.update({
      where: { id },
      data: updateData
    });
    await StaffNewsService.requestAnswered('EXPENSE', expense.status, updated);
    return updated;
  }

  public static async deleteExpense(companyId: string, id: string, login: Login) {
    const expense = await prisma.expenseClaim.findFirst({
      where: { id, employee: { companyId } },
      include: { employee: { select: { userId: true } } }
    });
    if (!expense) throw new AppError('Expense claim not found', 404);
    await assertCanChange(login, expense);

    return prisma.expenseClaim.delete({ where: { id } });
  }
}
