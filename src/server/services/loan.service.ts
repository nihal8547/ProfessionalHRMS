import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { parsePaginationParams, buildPaginationMeta } from '../utils/query-builder';

export class LoanService {
  public static async getLoans(companyId: string, query?: any) {
    const { page, limit, skip, take } = parsePaginationParams(query);
    const search = query?.search?.trim();
    const status = query?.status?.trim();

    const where: any = {
      employee: { companyId }
    };

    if (status && status !== 'ALL') {
      where.status = status;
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

    const [total, loans, totalDisbursedAgg, pendingRecoveriesAgg, activeLoansCount, nextDeductionAgg] = await Promise.all([
      prisma.employeeLoan.count({ where }),
      prisma.employeeLoan.findMany({
        where,
        include: {
          employee: { select: { firstName: true, lastName: true, empCode: true, department: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      prisma.employeeLoan.aggregate({
        where: { employee: { companyId } },
        _sum: { totalAmount: true }
      }),
      prisma.employeeLoan.aggregate({
        where: {
          employee: { companyId },
          status: { in: ['ACTIVE', 'APPROVED', 'PENDING_APPROVAL'] }
        },
        _sum: { remainingAmount: true }
      }),
      prisma.employeeLoan.count({
        where: { employee: { companyId }, status: 'ACTIVE' }
      }),
      prisma.employeeLoan.aggregate({
        where: { employee: { companyId }, status: 'ACTIVE' },
        _sum: { monthlyDeduction: true }
      })
    ]);

    const metrics = {
      activeLoansCount,
      totalDisbursed: Number(totalDisbursedAgg._sum.totalAmount || 0),
      pendingRecoveries: Number(pendingRecoveriesAgg._sum.remainingAmount || 0),
      nextDeductionRun: Number(nextDeductionAgg._sum.monthlyDeduction || 0)
    };

    return {
      data: loans,
      pagination: buildPaginationMeta(total, page, limit),
      metrics
    };
  }

  public static async issueLoan(companyId: string, data: any) {
    const { employeeId, type, totalAmount, installments, reason } = data;

    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, companyId }
    });

    if (!employee) {
      throw new AppError('Employee not found or does not belong to your company', 404);
    }

    const monthlyDeduction = Number(totalAmount) / Number(installments);

    const loan = await prisma.employeeLoan.create({
      data: {
        employeeId,
        type: type || 'Personal Loan',
        totalAmount: Number(totalAmount),
        installments: Number(installments),
        monthlyDeduction,
        remainingAmount: Number(totalAmount),
        reason,
        status: 'PENDING_APPROVAL'
      }
    });

    return loan;
  }

  public static async updateLoan(companyId: string, id: string, data: any) {
    const loan = await prisma.employeeLoan.findFirst({
      where: { id, employee: { companyId } }
    });
    if (!loan) throw new AppError('Loan not found', 404);

    const updateData: any = {};
    if (data.type !== undefined) updateData.type = data.type;
    if (data.reason !== undefined) updateData.reason = data.reason;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.totalAmount !== undefined || data.installments !== undefined) {
      const totalAmount = data.totalAmount !== undefined ? Number(data.totalAmount) : Number(loan.totalAmount);
      const installments = data.installments !== undefined ? Number(data.installments) : Number(loan.installments);
      updateData.totalAmount = totalAmount;
      updateData.installments = installments;
      updateData.monthlyDeduction = installments > 0 ? totalAmount / installments : totalAmount;
      if (data.remainingAmount !== undefined) {
        updateData.remainingAmount = Number(data.remainingAmount);
      } else {
        updateData.remainingAmount = totalAmount;
      }
    }

    return prisma.employeeLoan.update({
      where: { id },
      data: updateData
    });
  }

  public static async deleteLoan(companyId: string, id: string) {
    const loan = await prisma.employeeLoan.findFirst({
      where: { id, employee: { companyId } }
    });
    if (!loan) throw new AppError('Loan not found', 404);

    return prisma.employeeLoan.delete({ where: { id } });
  }
}
