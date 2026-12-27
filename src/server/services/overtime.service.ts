import { prisma } from '../lib/prisma';
import { PrismaClient, OvertimeRateType } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { assertCanAskFor, assertCanChange, Login } from '../lib/access';
import { StaffNewsService } from './staff-news.service';



/** The platform admin is not a company login, so it cannot be stored as the approver. */
export const approverId = (login: Login) => (login.isSuperAdmin ? null : login.id);

export class OvertimeService {
  public static async getOvertimes(companyId: string, query?: any) {
    const records = await prisma.overtimeRecord.findMany({
      where: { employee: { companyId } },
      include: {
        employee: { select: { firstName: true, lastName: true, empCode: true, department: true } },
        approvedBy: { select: { email: true } },
      },
      orderBy: { createdAt: 'desc' }
    });
    return records;
  }

  public static async logOvertime(companyId: string, data: any, login: Login) {
    const { employeeId, date, hours, rateType, reason } = data;
    await assertCanAskFor(login, [data.employeeId]);

    if (Number(hours) > 12) {
      throw new AppError('Overtime hours cannot exceed 12 hours per day', 400);
    }

    // Validation removed for unlimited hours
    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, companyId }
    });

    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    // Calculations
    const basicSalary = Number(employee.basicSalary);
    if (basicSalary <= 0) {
      throw new AppError('Employee does not have a basic salary configured', 400);
    }

    const hourlyRate = (basicSalary / 30) / 8;
    const multiplier = rateType === 'DAY_REGULAR' ? 1.25 : 1.50;
    const totalAmount = hourlyRate * multiplier * Number(hours);

    const record = await prisma.overtimeRecord.create({
      data: {
        employeeId,
        date: new Date(date),
        hours: Number(hours),
        rateType: rateType as OvertimeRateType,
        multiplier,
        hourlyRate,
        totalAmount,
        reason,
        status: 'PENDING'
      }
    });
    StaffNewsService.webChanged(companyId, 'overtimes');

    return record;
  }

  public static async logBulkOvertime(companyId: string, entries: any[], login: Login) {
    const employeeIds = Array.from(new Set(entries.map((e) => e.employeeId as string)));
    await assertCanAskFor(login, employeeIds);
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const employees = await prisma.employee.findMany({
      where: isSuper ? { id: { in: employeeIds } } : { id: { in: employeeIds }, companyId }
    });
    const empMap = new Map(employees.map((e) => [e.id, e]));

    const recordsToCreate = entries.map((entry, idx) => {
      const { employeeId, date, hours, rateType = 'DAY_REGULAR', reason } = entry;
      if (Number(hours) > 12) {
        throw new AppError(`Entry #${idx + 1}: Overtime hours cannot exceed 12 hours per day`, 400);
      }
      const employee = empMap.get(employeeId);
      if (!employee) {
        throw new AppError(`Entry #${idx + 1}: Employee not found`, 404);
      }
      const basicSalary = Number(employee.basicSalary);
      if (basicSalary <= 0) {
        throw new AppError(`Entry #${idx + 1}: ${employee.firstName} ${employee.lastName} does not have a basic salary configured`, 400);
      }

      const hourlyRate = (basicSalary / 30) / 8;
      const multiplier = rateType === 'DAY_REGULAR' ? 1.25 : 1.50;
      const totalAmount = hourlyRate * multiplier * Number(hours);

      return {
        employeeId,
        date: new Date(date),
        hours: Number(hours),
        rateType: rateType as OvertimeRateType,
        multiplier,
        hourlyRate,
        totalAmount,
        reason: reason || '',
        status: 'PENDING' as const
      };
    });

    return prisma.$transaction(
      recordsToCreate.map((data) => prisma.overtimeRecord.create({ data }))
    );
  }

  public static async updateOvertime(companyId: string, id: string, data: any, login: Login) {
    const { hours, rateType, reason } = data;

    if (hours && Number(hours) > 12) {
      throw new AppError('Overtime hours cannot exceed 12 hours per day', 400);
    }

    const record = await prisma.overtimeRecord.findUnique({
      where: { id },
      include: { employee: true }
    });

    if (!record || record.employee.companyId !== companyId) {
      throw new AppError('Overtime record not found', 404);
    }

    await assertCanChange(login, record, data.status);

    // Only these fields may change. The person, the pay and the payroll link never come from the request.
    const updateData: any = {};
    if (data.reason !== undefined) updateData.reason = data.reason;
    if (data.status && data.status !== record.status) {
      updateData.status = data.status;
      updateData.approvedById = data.status === 'APPROVED' ? approverId(login) : null;
    }
    if (data.date) {
      updateData.date = new Date(data.date);
    }

    if (hours || rateType) {
      const basicSalary = Number(record.employee.basicSalary);
      const hourlyRate = (basicSalary / 30) / 8;
      const newRateType = rateType || record.rateType;
      const multiplier = newRateType === 'DAY_REGULAR' ? 1.25 : 1.50;
      const newHours = hours ? Number(hours) : Number(record.hours);
      
      updateData.hourlyRate = hourlyRate;
      updateData.multiplier = multiplier;
      updateData.totalAmount = hourlyRate * multiplier * newHours;
      if (hours) updateData.hours = newHours;
      if (rateType) updateData.rateType = newRateType as OvertimeRateType;
    }

    const updatedRecord = await prisma.overtimeRecord.update({
      where: { id },
      data: updateData
    });

    await StaffNewsService.requestAnswered('OVERTIME', record.status, updatedRecord);
    return updatedRecord;
  }

  public static async deleteOvertime(companyId: string, id: string, login: Login) {
    const record = await prisma.overtimeRecord.findUnique({
      where: { id },
      include: { employee: true }
    });

    if (!record || record.employee.companyId !== companyId) {
      throw new AppError('Overtime record not found', 404);
    }

    await assertCanChange(login, record);
    await prisma.overtimeRecord.delete({
      where: { id }
    });

    return { message: 'Overtime record deleted successfully' };
  }
}
