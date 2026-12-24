import { prisma } from '../lib/prisma';
import { PrismaClient, EmployeeStatus } from '@prisma/client';
import { differenceInDays, differenceInYears, differenceInMonths } from 'date-fns';
import { AppError } from '../middlewares/error.middleware';

export class GratuityService {
  /**
   * Calculates EOSB / Gratuity according to Qatar Labor Law Article 54.
   * @param basicSalary Employee's basic monthly salary (excluding allowances).
   * @param joinDate Date employee joined.
   * @param lastWorkingDate Date employee is terminating/resigning.
   */
  public static calculateGratuity(basicSalary: number, joinDate: Date, lastWorkingDate: Date): number {
    const totalDaysOfService = differenceInDays(lastWorkingDate, joinDate);

    // Minimum 1 full year (365 days) of continuous service required for gratuity
    if (totalDaysOfService < 365) {
      return 0;
    }

    const dailyBasicWage = basicSalary / 30;
    // Minimum 21 days for each completed year. Fractional years calculated proportionally.
    const fractionalYears = totalDaysOfService / 365.25; 
    const gratuityAmount = fractionalYears * 21 * dailyBasicWage;

    return Number(gratuityAmount.toFixed(2));
  }

  public static async calculatePreview(companyId: string, payload: any) {
    const { employeeId, lastWorkingDate, unusedLeaveDays = 0, noticePeriodPay = 0, otherAdditions = 0, deductions = 0 } = payload;
    
    const employee = await prisma.employee.findFirst({ where: { id: employeeId, companyId } });
    
    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    const lastDate = new Date(lastWorkingDate);
    const joinDate = new Date(employee.joinDate);

    if (lastDate < joinDate) {
      throw new AppError('Last working date cannot be earlier than join date', 400);
    }

    const basicSalary = Number(employee.basicSalary);
    const dailyBasicWage = basicSalary / 30;
    const serviceDays = differenceInDays(lastDate, joinDate);

    const years = differenceInYears(lastDate, joinDate);
    const months = differenceInMonths(lastDate, joinDate) % 12;
    const remainingDays = serviceDays - Math.floor(years * 365.25) - Math.floor(months * 30.44);
    const durationText = `${years} Years, ${months} Months, ${remainingDays > 0 ? remainingDays : 0} Days`;

    const gratuityAmount = this.calculateGratuity(basicSalary, joinDate, lastDate);
    const leaveEncashment = Number((unusedLeaveDays * dailyBasicWage).toFixed(2));
    
    const netSettlement = gratuityAmount + leaveEncashment + Number(noticePeriodPay) + Number(otherAdditions) - Number(deductions);

    return {
      employeeId,
      empCode: employee.empCode,
      firstName: employee.firstName,
      lastName: employee.lastName,
      joinDate,
      lastWorkingDate: lastDate,
      serviceDays,
      totalDays: serviceDays,
      durationText,
      isEligible: serviceDays >= 365,
      basicSalary,
      dailyBasicWage: Number(dailyBasicWage.toFixed(2)),
      gratuityAmount,
      leaveEncashment,
      noticePeriodPay: Number(noticePeriodPay),
      pendingDeductions: Number(deductions),
      breakdown: {
        gratuityAmount,
        leaveEncashment,
        noticePeriodPay: Number(noticePeriodPay),
        otherAdditions: Number(otherAdditions),
        deductions: Number(deductions)
      },
      netSettlement: Number(netSettlement.toFixed(2))
    };
  }

  public static async finalizeSettlement(companyId: string, payload: any) {
    const preview = await this.calculatePreview(companyId, payload);
    const { type } = payload; // 'RESIGNED' or 'TERMINATED'

    const employeeStatus = type === 'TERMINATED' ? EmployeeStatus.TERMINATED : EmployeeStatus.RESIGNED;

    return prisma.$transaction(async (tx: any) => {
      // Create settlement record
      const settlement = await tx.finalSettlement.create({
        data: {
          employeeId: preview.employeeId,
          endDate: preview.lastWorkingDate,
          reason: type === 'TERMINATED' ? 'TERMINATION' : 'RESIGNATION', 
          serviceYears: preview.serviceDays / 365.25,
          eosbAmount: preview.breakdown.gratuityAmount,
          leaveEncashment: preview.breakdown.leaveEncashment,
          deductions: preview.breakdown.deductions,
          netPayout: preview.netSettlement
        }
      });

      // Update employee status
      await tx.employee.update({
        where: { id: preview.employeeId },
        data: { status: employeeStatus }
      });

      return settlement;
    });
  }

  public static async getSettlementByEmployeeId(companyId: string, employeeId: string) {
    const settlement = await prisma.finalSettlement.findFirst({
      where: {
        employee: { id: employeeId, companyId }
      },
      include: {
        employee: { select: { firstName: true, lastName: true, empCode: true, qidNumber: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!settlement) {
      throw new AppError('Settlement record not found for this employee', 404);
    }

    return settlement;
  }
}
