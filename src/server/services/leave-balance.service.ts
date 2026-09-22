import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { differenceInMonths, differenceInDays } from 'date-fns';



export class LeaveBalanceService {
  public static async getLeaveBalances(companyId: string) {
    const employees = await prisma.employee.findMany({
      where: { companyId, status: 'ACTIVE' },
      include: {
        leaveRequests: {
          where: {
            status: 'APPROVED'
          }
        },
        _count: {
          select: { leaveRequests: true }
        }
      },
      orderBy: { firstName: 'asc' }
    });

    const today = new Date();

    const balances = employees.map(emp => {
      // Calculate Total Entitled Leaves (30 days per year -> 2.5 days per month)
      const monthsSinceJoined = differenceInMonths(today, emp.joinDate);
      const totalEntitledLeaves = Math.max(0, monthsSinceJoined * 2.5);

      // Calculate Used Leaves (Only ANNUAL, and only leaves that have already started/happened)
      const usedLeaves = emp.leaveRequests
        .filter(req => req.leaveType === 'ANNUAL' && req.startDate <= today)
        .reduce((sum, req) => sum + Number(req.daysRequested), 0);
        
      // Calculate Total Approved Leaves (All types, only leaves that have already started/happened)
      const totalApprovedLeaves = emp.leaveRequests
        .filter(req => req.startDate <= today)
        .reduce((sum, req) => sum + Number(req.daysRequested), 0);
      
      // Calculate Balance
      const balanceLeaves = totalEntitledLeaves - usedLeaves;

      // Find Next Leave Day (closest approved leave in the future)
      const futureLeaves = emp.leaveRequests
        .filter(req => req.startDate > today)
        .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
      
      let nextLeaveDay = null;
      let daysToNextLeave = null;

      if (futureLeaves.length > 0) {
        nextLeaveDay = futureLeaves[0].startDate;
        daysToNextLeave = differenceInDays(nextLeaveDay, today);
      }

      return {
        id: emp.id,
        firstName: emp.firstName,
        lastName: emp.lastName,
        empCode: emp.empCode,
        department: emp.department,
        joinDate: emp.joinDate,
        totalEntitledLeaves: Number(totalEntitledLeaves.toFixed(2)),
        usedLeaves: Number(usedLeaves.toFixed(2)),
        totalApprovedLeaves: Number(totalApprovedLeaves.toFixed(2)),
        balanceLeaves: Number(balanceLeaves.toFixed(2)),
        nextLeaveDay,
        daysToNextLeave
      };
    });

    return balances;
  }
}
