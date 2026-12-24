import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class ApprovalService {
  public static async getPendingApprovals(companyId: string) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const empFilter = isSuper ? {} : { companyId };

    // 1. Get Leave Requests
    const leaves = await prisma.leaveRequest.findMany({
      where: { employee: empFilter, status: 'PENDING' },
      include: { employee: { select: { firstName: true, lastName: true, empCode: true, department: true } } }
    });

    // 2. Get Loan Requests
    const loans = await prisma.employeeLoan.findMany({
      where: { employee: empFilter, status: 'PENDING_APPROVAL' },
      include: { employee: { select: { firstName: true, lastName: true, empCode: true, department: true } } }
    });

    // 3. Get Expense Claims
    const expenses = await (prisma as any).expenseClaim.findMany({
      where: { employee: empFilter, status: 'PENDING_APPROVAL' },
      include: { employee: { select: { firstName: true, lastName: true, empCode: true, department: true } } }
    });

    // 4. Get Overtime Requests
    const overtimes = await prisma.overtimeRecord.findMany({
      where: { employee: empFilter, status: 'PENDING' },
      include: { employee: { select: { firstName: true, lastName: true, empCode: true, department: true } } }
    });

    // Normalize everything into a unified array
    const normalizedLeaves = leaves.map(leave => ({
      id: leave.id,
      type: 'LEAVE',
      employee: leave.employee,
      details: `${leave.leaveType} Leave`,
      amountOrDuration: `${leave.daysRequested} Days`,
      date: leave.createdAt,
      status: leave.status,
      raw: leave
    }));

    const normalizedLoans = loans.map(loan => ({
      id: loan.id,
      type: 'LOAN',
      employee: loan.employee,
      details: loan.type,
      amountOrDuration: `QAR ${loan.totalAmount}`,
      date: loan.createdAt,
      status: loan.status,
      raw: loan
    }));

    const normalizedExpenses = expenses.map((expense: any) => ({
      id: expense.id,
      type: 'EXPENSE',
      employee: expense.employee,
      details: expense.category,
      amountOrDuration: `QAR ${expense.amount}`,
      date: expense.createdAt,
      status: expense.status,
      raw: expense
    }));

    const normalizedOvertimes = overtimes.map(overtime => ({
      id: overtime.id,
      type: 'OVERTIME',
      employee: overtime.employee,
      details: `Overtime (${overtime.rateType === 'DAY_REGULAR' ? 'Regular' : 'Night/Weekend'})`,
      amountOrDuration: `${overtime.hours} Hours (QAR ${overtime.totalAmount})`,
      date: overtime.createdAt,
      status: overtime.status,
      raw: overtime
    }));

    const allPending = [...normalizedLeaves, ...normalizedLoans, ...normalizedExpenses, ...normalizedOvertimes];
    
    // Sort by date descending
    allPending.sort((a, b) => b.date.getTime() - a.date.getTime());

    return allPending;
  }

  public static async processAction(type: string, id: string, action: 'APPROVE' | 'REJECT', companyId: string) {
    const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    
    switch (type.toUpperCase()) {
      case 'LEAVE':
        return await prisma.leaveRequest.update({
          where: { id },
          data: { status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' }
        });
        
      case 'LOAN':
        return await prisma.employeeLoan.update({
          where: { id },
          data: { status: action === 'APPROVE' ? 'ACTIVE' : 'REJECTED' }
        });
        
      case 'EXPENSE':
        return await (prisma as any).expenseClaim.update({
          where: { id },
          data: { status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' }
        });
        
      case 'OVERTIME':
        return await prisma.overtimeRecord.update({
          where: { id },
          data: { 
            status: newStatus,
            approvedById: action === 'APPROVE' ? undefined : undefined // would ideally pass user.id but we don't have it here
          }
        });
        
      default:
        throw new AppError('Invalid approval type', 400);
    }
  }
}
