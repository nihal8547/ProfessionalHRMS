import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class LoanService {
  public static async getLoans(companyId: string) {
    const loans = await prisma.employeeLoan.findMany({
      where: { employee: { companyId } },
      include: {
        employee: { select: { firstName: true, lastName: true, empCode: true, department: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return loans;
  }

  public static async issueLoan(companyId: string, data: any) {
    const { employeeId, type, totalAmount, installments, reason } = data;

    const employee = await prisma.employee.findUnique({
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
}
