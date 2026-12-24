import { prisma } from '../lib/prisma';
import { PrismaClient, EmployeeStatus } from '@prisma/client';
import { addDays, isAfter, isBefore, format, parseISO } from 'date-fns';



export class DashboardService {
  static async getMetrics(companyId: string) {
    const today = new Date();
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    
    // 1. Workforce Status
    const employees = await prisma.employee.findMany({
      where: isSuper ? {} : { companyId },
      select: { id: true, status: true, basicSalary: true, housingAllowance: true, transportAllowance: true, firstName: true, lastName: true }
    });

    const activeWorkforce = {
      active: employees.filter(e => e.status === EmployeeStatus.ACTIVE).length,
      probation: 0,
      terminated: employees.filter(e => e.status === EmployeeStatus.TERMINATED).length,
    };

    // 2. Payroll Estimate
    // Naive sum of active employees' basic + housing + transport
    const estimateQar = employees
      .filter(e => e.status !== EmployeeStatus.TERMINATED && e.status !== EmployeeStatus.RESIGNED)
      .reduce((sum, e) => sum + Number(e.basicSalary || 0) + Number(e.housingAllowance || 0) + Number(e.transportAllowance || 0), 0);

    // 3. Expiries (Documents & Company credentials)
    const thirtyDaysFromNow = addDays(today, 30);
    
    const documents = await prisma.employeeDocument.findMany({
      where: {
        employee: isSuper 
          ? { status: { notIn: [EmployeeStatus.TERMINATED, EmployeeStatus.RESIGNED] } } 
          : { companyId, status: { notIn: [EmployeeStatus.TERMINATED, EmployeeStatus.RESIGNED] } },
        expiryDate: { lte: thirtyDaysFromNow, gte: today }
      },
      include: { employee: { select: { firstName: true, lastName: true } } }
    });

    const companyDocs = await prisma.companyDocument.findMany({
      where: isSuper 
        ? { expiryDate: { lte: thirtyDaysFromNow, gte: today } } 
        : { companyId, expiryDate: { lte: thirtyDaysFromNow, gte: today } }
    });

    const expiriesList = [
      ...documents.map(d => {
        const diffTime = Math.abs(d.expiryDate.getTime() - today.getTime());
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return {
          type: d.docType,
          name: `${d.employee.firstName} ${d.employee.lastName}`,
          daysLeft,
          severity: daysLeft <= 7 ? 'red' : daysLeft <= 15 ? 'orange' : 'yellow'
        };
      }),
      ...companyDocs.map(d => {
        const diffTime = Math.abs(d.expiryDate.getTime() - today.getTime());
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return {
          type: d.type,
          name: 'Company Document',
          daysLeft,
          severity: daysLeft <= 7 ? 'red' : daysLeft <= 15 ? 'orange' : 'yellow'
        };
      })
    ].sort((a, b) => a.daysLeft - b.daysLeft);

    const criticalExpiries = expiriesList.filter(e => e.severity === 'red' || e.severity === 'orange').length;

    // 4. Today Leaves
    const leaves = await prisma.leaveRequest.findMany({
      where: {
        ...(isSuper ? {} : { employee: { companyId } }),
        status: 'APPROVED',
        startDate: { lte: today },
        endDate: { gte: today }
      },
      include: { employee: { select: { firstName: true, lastName: true } } }
    });

    const todayLeaves = leaves.map(l => ({
      name: `${l.employee.firstName} ${l.employee.lastName}`,
      type: l.leaveType
    }));

    // 5. Attendance (Real data for today)
    const activeCount = activeWorkforce.active + activeWorkforce.probation;
    
    const todayStart = new Date(today);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const todayAttendance = await prisma.attendanceRecord.findMany({
      where: {
        ...(isSuper ? {} : { employee: { companyId } }),
        date: { gte: todayStart, lte: todayEnd },
      },
      include: { employee: true }
    });

    const presentCount = todayAttendance.filter(a => a.checkIn !== null).length;
    // Late could be defined as checkIn after 9 AM, assuming standard 9-5 for now, or just if `status` implies late (we check if checkIn > 9:00 AM)
    const lateCount = todayAttendance.filter(a => {
      if (!a.checkIn) return false;
      const checkInHour = a.checkIn.getHours();
      const checkInMinute = a.checkIn.getMinutes();
      return (checkInHour > 9 || (checkInHour === 9 && checkInMinute > 0)); // Very basic threshold
    }).length;
    const onTimeCount = presentCount - lateCount;
    // Absent is total active - present (unless on leave)
    const absentCount = Math.max(0, activeCount - presentCount - leaves.length);

    // Ramadan check
    // Very basic check: Is current month March/April approx?
    // We'll leave it as false for now until CompanySettings model is properly defined.
    const attendance = {
      presentPct: activeCount > 0 ? Math.round((presentCount / activeCount) * 100) : 0,
      onTime: onTimeCount,
      late: lateCount,
      absent: absentCount,
      isRamadan: false
    };

    // 6. Summer Ban
    const month = today.getMonth() + 1;
    const date = today.getDate();
    // June 1 to Sept 15
    const isSummerBanActive = (month >= 6 && month <= 8) || (month === 9 && date <= 15);

    return {
      activeWorkforce,
      criticalExpiries,
      monthlyPayroll: { estimateQar, status: 'Drafting' },
      attendance,
      expiriesList,
      todayLeaves,
      isSummerBanActive
    };
  }
}
