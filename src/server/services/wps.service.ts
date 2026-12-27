import { prisma } from '../lib/prisma';
import { PrismaClient, PayrollStatus, EmployeeStatus } from '@prisma/client';
import { StaffNewsService } from './staff-news.service';
import { AppError } from '../middlewares/error.middleware';
import { format } from 'date-fns';

export class WpsService {
  /**
   * Internal helper to calculate the payroll for a given month on the fly.
   */
  private static async _calculatePayrollForMonth(companyId: string, month: number, year: number) {
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);

    const employees = await prisma.employee.findMany({
      where: { companyId, status: { in: [EmployeeStatus.ACTIVE] } },
      include: {
        overtimeRecords: {
          where: { status: 'APPROVED', date: { gte: startOfMonth, lte: endOfMonth } }
        },
        leaveRequests: {
          where: {
            status: 'APPROVED',
            startDate: { lte: endOfMonth },
            endDate: { gte: startOfMonth }
          }
        }
      }
    });

    let totalBasic = 0;
    let totalOvertime = 0;
    let totalDeductions = 0;
    let totalNetPay = 0;

    const currentYearStart = new Date(year, 0, 1);

    const payrollItemsData = await Promise.all(employees.map(async emp => {
      const basic = Number(emp.basicSalary);
      const housing = Number(emp.housingAllowance);
      const transport = Number(emp.transportAllowance);
      const other = Number(emp.otherAllowances);
      
      const allowances = housing + transport + other;
      
      // Statutory Daily & Hourly Basic per Qatar Labor Law
      const dailyBasic = basic / 30;
      const hourlyBasic = dailyBasic / 8;
      const dailyGross = (basic + allowances) / 30;

      let regularOtHours = 0;
      let specialOtHours = 0;
      let extraHoursPay = 0;

      // Calculate Overtime Pay
      emp.overtimeRecords.forEach(ot => {
        const hours = Number(ot.hours);
        if (ot.rateType === 'DAY_REGULAR' || Number(ot.multiplier) === 1.25) {
          regularOtHours += hours;
          extraHoursPay += (hours * hourlyBasic * 1.25);
        } else {
          specialOtHours += hours;
          extraHoursPay += (hours * hourlyBasic * 1.50);
        }
      });

      let absentDays = 0;
      let unpaidLeaveDays = 0;
      let sickLeaveDaysThisMonth = 0;

      // Extract absences and leaves
      emp.leaveRequests.forEach((leave: any) => {
        const overlapStart = leave.startDate > startOfMonth ? leave.startDate : startOfMonth;
        const overlapEnd = leave.endDate < endOfMonth ? leave.endDate : endOfMonth;
        
        if (overlapStart <= overlapEnd) {
          const diffTime = Math.abs(overlapEnd.getTime() - overlapStart.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
          
          if (leave.leaveType === 'ABSENCE') absentDays += diffDays;
          else if (leave.leaveType === 'UNPAID') unpaidLeaveDays += diffDays;
          else if (leave.leaveType === 'SICK') sickLeaveDaysThisMonth += diffDays;
        }
      });

      // Sick Leave Tiered Deduction (Art 82)
      let sickLeaveDeduction = 0;
      if (sickLeaveDaysThisMonth > 0) {
        const pastSickLeaves = await prisma.leaveRequest.findMany({
          where: {
            employeeId: emp.id,
            leaveType: 'SICK',
            status: 'APPROVED',
            startDate: { gte: currentYearStart, lt: startOfMonth }
          }
        });
        
        let cumulativeSickDaysBefore = 0;
        pastSickLeaves.forEach(sl => {
           const sStart = sl.startDate > currentYearStart ? sl.startDate : currentYearStart;
           const sEnd = sl.endDate;
           if (sStart <= sEnd) {
             const diffTime = Math.abs(sEnd.getTime() - sStart.getTime());
             cumulativeSickDaysBefore += Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
           }
        });

        for (let i = 0; i < sickLeaveDaysThisMonth; i++) {
          const dayOfSick = cumulativeSickDaysBefore + i + 1;
          if (dayOfSick > 14 && dayOfSick <= 42) {
            sickLeaveDeduction += (dailyBasic * 0.5); // 50% pay -> 50% deduction
          } else if (dayOfSick > 42) {
            sickLeaveDeduction += dailyBasic; // Unpaid
          }
        }
      }

      // Calculations
      const absenceDeduction = absentDays * dailyGross;
      const otherDeductions = unpaidLeaveDays * dailyGross;
      
      const totalEmpDeductions = sickLeaveDeduction + absenceDeduction + otherDeductions;
      const netSalary = (basic + allowances + extraHoursPay) - totalEmpDeductions;

      totalBasic += basic;
      totalOvertime += extraHoursPay;
      totalDeductions += totalEmpDeductions;
      totalNetPay += netSalary;

      const calculationBreakdown = {
        dailyBasic: dailyBasic.toFixed(2),
        hourlyBasic: hourlyBasic.toFixed(2),
        dailyGross: dailyGross.toFixed(2),
        sickLeaveDaysThisMonth,
        unpaidLeaveDays
      };

      return {
        id: `draft-${emp.id}`, // Temporary ID for frontend keying
        employeeId: emp.id,
        employee: {
          firstName: emp.firstName,
          lastName: emp.lastName,
          empCode: emp.empCode,
          qidNumber: emp.qidNumber,
          bankIban: emp.bankIban
        },
        basicSalary: basic,
        housingAllowance: housing,
        transportAllowance: transport,
        otherAllowances: other,
        regularOtHours,
        specialOtHours,
        extraHoursPay,
        absentDays,
        unpaidLeaveDays,
        sickLeaveDeduction,
        absenceDeduction,
        otherDeductions,
        netSalary,
        calculationBreakdown
      };
    }));

    return {
      id: `draft-batch-${month}-${year}`,
      companyId,
      month,
      year,
      status: PayrollStatus.DRAFT,
      totalEmployees: payrollItemsData.length,
      totalBasic,
      totalOvertime,
      totalDeductions,
      totalNetPay,
      createdAt: new Date(),
      items: payrollItemsData
    };
  }

  /**
   * Returns the live computed payroll, OR the locked/persisted one if it exists.
   */
  public static async getLiveMonthlyPayroll(companyId: string, month: number, year: number) {
    const existing = await prisma.payrollBatch.findFirst({
      where: { companyId, month, year, status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] } },
      include: {
        items: {
          include: {
            employee: { select: { firstName: true, lastName: true, empCode: true, qidNumber: true, bankIban: true } }
          }
        }
      }
    });

    if (existing) {
      // If locked or paid, return the immutable snapshot
      return [existing];
    }

    // Otherwise, compute and return live data
    const liveBatch = await this._calculatePayrollForMonth(companyId, month, year);
    return [liveBatch];
  }

  /**
   * Locks the live computation permanently into the database.
   */
  public static async lockPayroll(companyId: string, month: number, year: number) {
    const existing = await prisma.payrollBatch.findFirst({
      where: { companyId, month, year }
    });

    if (existing) {
      if (existing.status === PayrollStatus.APPROVED || existing.status === PayrollStatus.PAID) {
        throw new AppError('This month is already locked or paid.', 400);
      }
      // Delete any previous drafts for a clean slate
      await prisma.payrollBatch.delete({ where: { id: existing.id } });
    }

    const draftData = await this._calculatePayrollForMonth(companyId, month, year);

    if (draftData.items.length === 0) {
      throw new AppError('No active employees found to generate payroll', 404);
    }

    const batch = await prisma.$transaction(async (tx) => {
      const createdBatch = await tx.payrollBatch.create({
        data: {
          companyId,
          month,
          year,
          status: PayrollStatus.APPROVED,
          totalEmployees: draftData.totalEmployees,
          totalBasic: draftData.totalBasic,
          totalOvertime: draftData.totalOvertime,
          totalDeductions: draftData.totalDeductions,
          totalNetPay: draftData.totalNetPay
        }
      });

      const dbItems = draftData.items.map(item => {
        const { id, employee, ...rest } = item;
        return {
          ...rest,
          batchId: createdBatch.id
        };
      });

      await tx.payrollItem.createMany({ data: dbItems });

      const createdItems = await tx.payrollItem.findMany({
        where: { batchId: createdBatch.id }
      });

      // Update OvertimeRecords to PAID_IN_PAYROLL
      const startOfMonth = new Date(year, month - 1, 1);
      const endOfMonth = new Date(year, month, 0, 23, 59, 59);
      for (const item of createdItems) {
        await tx.overtimeRecord.updateMany({
          where: { 
            employeeId: item.employeeId, 
            status: 'APPROVED',
            date: { gte: startOfMonth, lte: endOfMonth }
          },
          data: { status: 'PAID_IN_PAYROLL', payrollItemId: item.id }
        });
      }

      return createdBatch;
    });

    await this.tellStaff(batch.id, month, year);
    return batch;
  }

  /**
   * Unlocks a locked payroll, reverting it back to live mode.
   */
  public static async unlockPayroll(companyId: string, month: number, year: number) {
    const existing = await (prisma as any).payrollBatch.findFirst({
      where: { companyId, month, year }
    });

    if (!existing) {
      throw new AppError('No locked payroll found for this month.', 404);
    }

    // Completely delete the batch to revert to live tracking
    await (prisma as any).payrollBatch.delete({ where: { id: existing.id } });
    return { success: true, message: 'Payroll unlocked and reverted to live mode' };
  }

  // --- SIF File Generation ---
  public static async getPayrollById(companyId: string, id: string) {
    const payroll = await prisma.payrollBatch.findFirst({
      where: { id, companyId },
      include: {
        items: {
          include: {
            employee: { select: { firstName: true, lastName: true, empCode: true, qidNumber: true, bankIban: true } }
          }
        }
      }
    });

    if (!payroll) {
      throw new AppError('Payroll Batch not found', 404);
    }

    return payroll;
  }

  public static async generateSifFile(companyId: string, id: string) {
    const payroll = await prisma.payrollBatch.findFirst({
      where: { id, companyId },
      include: {
        items: {
          include: { employee: true }
        }
      }
    });

    if (!payroll) {
      throw new AppError('Payroll Batch not found', 404);
    }

    const company = await prisma.company.findFirst({ where: { id: companyId } });
    if (!company) {
      throw new AppError('Company not found', 404);
    }

    const { items } = payroll;
    
    // Header Calculations
    const fileCreationDate = format(new Date(), 'yyyyMMdd');
    const fileCreationTime = format(new Date(), 'HHmmss');
    const salaryYearMonth = `${payroll.year}${String(payroll.month).padStart(2, '0')}`;
    const totalRecords = items.length;
    const totalAmount = Number(payroll.totalNetPay).toFixed(2);
    
    // Extract bank short code from IBAN (characters 5-8 in QA IBAN typically represent the bank)
    const payerBankShortCode = company.bankIban ? company.bankIban.substring(4, 8) : 'QNBA';

    // HDR,EmployerMOLId,PayerBankShortCode,FileCreationDate(YYYYMMDD),FileCreationTime(HHMMSS),SalaryYearMonth(YYYYMM),TotalRecords,TotalAmount,QAR
    const headerRecord = `HDR,${company.molId || ''},${payerBankShortCode},${fileCreationDate},${fileCreationTime},${salaryYearMonth},${totalRecords},${totalAmount},QAR`;

    // EDR,RecordNo,QID(11 digits),PassportNo,FullName,BankCode,IBAN(QA29),BasicSalary,ExtraHoursPay,Allowances,Deductions,NetSalary,SALARY,Comments
    const edrRecords = items.map((item: any, index: number) => {
      const recordNo = index + 1;
      const emp = item.employee;
      const fullName = `${emp.firstName} ${emp.lastName}`.trim().substring(0, 50);
      const bankCode = emp.bankIban?.substring(4, 8) || 'QNBA';
      const basicSalary = Number(item.basicSalary).toFixed(2);
      const extraHoursPay = Number(item.extraHoursPay).toFixed(2);
      const allowances = (Number(item.housingAllowance) + Number(item.transportAllowance) + Number(item.otherAllowances)).toFixed(2);
      const deductions = (Number(item.sickLeaveDeduction) + Number(item.absenceDeduction) + Number(item.otherDeductions)).toFixed(2);
      const netSalary = Number(item.netSalary).toFixed(2);
      
      return `EDR,${recordNo},${emp.qidNumber},${emp.passportNumber},${fullName},${bankCode},${emp.bankIban || ''},${basicSalary},${extraHoursPay},${allowances},${deductions},${netSalary},SALARY,Monthly Payroll`;
    });

    const sifContent = [headerRecord, ...edrRecords].join('\r\n');
    const fileName = `SIF_${salaryYearMonth}_${company.crNumber}.sif`;

    return { sifContent, fileName };
  }

  public static async updatePayrollStatus(companyId: string, id: string, status: PayrollStatus) {
    const payroll = await prisma.payrollBatch.findFirst({ where: { id, companyId } });
    if (!payroll) throw new AppError('Payroll Batch not found', 404);

    const updated = await prisma.payrollBatch.update({
      where: { id },
      data: { status }
    });
    const shown: PayrollStatus[] = [PayrollStatus.APPROVED, PayrollStatus.PAID];
    if (shown.includes(status) && !shown.includes(payroll.status)) await this.tellStaff(id, payroll.month, payroll.year);
    return updated;
  }

  private static async tellStaff(batchId: string, month: number, year: number) {
    const items = await prisma.payrollItem.findMany({ where: { batchId }, select: { id: true, employeeId: true } });
    const name = new Date(Date.UTC(year, month - 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    await StaffNewsService.add(items.map((item) => ({
      employeeId: item.employeeId, kind: 'PAYSLIP' as const, title: 'Your payslip is ready', body: name, refId: item.id
    })));
  }
}
