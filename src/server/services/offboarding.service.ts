import { prisma } from '../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class OffboardingService {
  public static async initiateOffboarding(companyId: string, data: any) {
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, companyId }
    });
    if (!employee) {
      throw new AppError('Employee not found in your company', 404);
    }

    const existingRecord = await prisma.offboardingRecord.findUnique({
      where: { employeeId: data.employeeId }
    });
    if (existingRecord) {
      throw new AppError('An offboarding record already exists for this employee. Please edit the existing record.', 400);
    }

    return prisma.offboardingRecord.create({
      data: {
        employeeId: data.employeeId,
        resignationDate: new Date(data.resignationDate),
        lastWorkingDay: new Date(data.lastWorkingDay),
        noticePeriodDays: Number(data.noticePeriodDays) || 0,
        reason: data.reason
      }
    });
  }

  public static async getOffboardingRecords(companyId: string) {
    return prisma.offboardingRecord.findMany({
      where: { employee: { companyId } },
      include: { employee: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  public static async updateOffboardingStatus(companyId: string, recordId: string, data: any) {
    const record = await prisma.offboardingRecord.findFirst({
      where: { id: recordId, employee: { companyId } },
      include: { employee: true }
    });
    if (!record) throw new AppError('Offboarding record not found', 404);

    const updated = await prisma.offboardingRecord.update({
      where: { id: recordId },
      data
    });

    // If marked as COMPLETED, auto-calculate EOSB and update Employee status
    if (data.status === 'COMPLETED' && record.status !== 'COMPLETED') {
      await this.calculateFinalSettlement(record);
      await prisma.employee.update({
        where: { id: record.employeeId },
        data: { status: 'RESIGNED' } // Or TERMINATED depending on reason
      });
    }

    return updated;
  }

  public static async updateOffboardingRecord(companyId: string, recordId: string, data: any) {
    const record = await prisma.offboardingRecord.findFirst({
      where: { id: recordId, employee: { companyId } }
    });
    if (!record) throw new AppError('Offboarding record not found', 404);

    return prisma.offboardingRecord.update({
      where: { id: recordId },
      data: {
        resignationDate: data.resignationDate ? new Date(data.resignationDate) : undefined,
        lastWorkingDay: data.lastWorkingDay ? new Date(data.lastWorkingDay) : undefined,
        noticePeriodDays: data.noticePeriodDays,
        reason: data.reason
      }
    });
  }

  public static async deleteOffboardingRecord(companyId: string, recordId: string) {
    const record = await prisma.offboardingRecord.findFirst({
      where: { id: recordId, employee: { companyId } }
    });
    if (!record) throw new AppError('Offboarding record not found', 404);

    return prisma.offboardingRecord.delete({
      where: { id: recordId }
    });
  }

  private static async calculateFinalSettlement(record: any) {
    const employee = record.employee;
    const joinDate = new Date(employee.joinDate);
    const lastDay = new Date(record.lastWorkingDay);
    
    // Service years
    const diffTime = Math.abs(lastDay.getTime() - joinDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const serviceYears = diffDays / 365;

    // Qatar Labor Law EOSB: 21 days for each year of service (Basic Salary only)
    const dailyRate = Number(employee.basicSalary) / 30;
    let eosbAmount = dailyRate * 21 * serviceYears;
    
    // Simple mock deduction and encashment (can be complex in reality)
    const leaveEncashment = 0; 
    const deductions = 0; 
    const netPayout = eosbAmount + leaveEncashment - deductions;

    await prisma.finalSettlement.create({
      data: {
        employeeId: employee.id,
        endDate: lastDay,
        reason: 'RESIGNATION', // Defaulting for simplicity
        serviceYears: serviceYears,
        eosbAmount: eosbAmount,
        leaveEncashment: leaveEncashment,
        deductions: deductions,
        netPayout: netPayout
      }
    });
  }

  // --- Flight Tickets ---

  public static async createFlightTicket(companyId: string, data: any) {
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, companyId }
    });
    if (!employee) throw new AppError('Employee not found', 404);

    return prisma.flightTicket.create({
      data: {
        employeeId: data.employeeId,
        requestType: data.requestType,
        destination: data.destination,
        preferredDate: new Date(data.preferredDate)
      }
    });
  }

  public static async getFlightTickets(companyId: string) {
    return prisma.flightTicket.findMany({
      where: { employee: { companyId } },
      include: { employee: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  public static async updateFlightTicket(companyId: string, ticketId: string, data: any) {
    const ticket = await prisma.flightTicket.findFirst({
      where: { id: ticketId, employee: { companyId } }
    });
    if (!ticket) throw new AppError('Flight ticket not found', 404);

    return prisma.flightTicket.update({
      where: { id: ticketId },
      data: {
        requestType: data.requestType,
        destination: data.destination,
        preferredDate: data.preferredDate ? new Date(data.preferredDate) : undefined,
        status: data.status,
        ticketUrl: data.ticketUrl,
        cost: data.cost
      }
    });
  }

  public static async deleteFlightTicket(companyId: string, ticketId: string) {
    const ticket = await prisma.flightTicket.findFirst({
      where: { id: ticketId, employee: { companyId } }
    });
    if (!ticket) throw new AppError('Flight ticket not found', 404);

    return prisma.flightTicket.delete({
      where: { id: ticketId }
    });
  }
}
