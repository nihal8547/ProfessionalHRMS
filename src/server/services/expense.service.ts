import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class ExpenseService {
  public static async getExpenses(companyId: string) {
    const expenses = await prisma.expenseClaim.findMany({
      where: { employee: { companyId } },
      include: {
        employee: { select: { firstName: true, lastName: true, empCode: true, department: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return expenses;
  }

  public static async submitExpense(companyId: string, data: any) {
    const { employeeId, category, amount, description, claimDate } = data;

    const employee = await prisma.employee.findUnique({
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
}
