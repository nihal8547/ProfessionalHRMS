import { prisma } from '../lib/prisma';
import { EmployeeStatus, LeaveStatus, LeaveType, DocType } from '@prisma/client';
import { startOfMonth, endOfMonth, parseISO, subMonths, format } from 'date-fns';

export class ReportService {
  /**
   * High level summary for Dashboard and Reports Hub
   */
  static async getSummary(companyId: string) {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);

    // 1. Headcount & Status Breakdown
    const employees = await prisma.employee.findMany({
      where: { companyId },
      select: {
        id: true,
        department: true,
        designation: true,
        nationality: true,
        status: true,
        basicSalary: true,
        housingAllowance: true,
        transportAllowance: true,
        otherAllowances: true,
        joinDate: true,
        bankIban: true,
      },
    });

    const totalHeadcount = employees.length;
    const activeCount = employees.filter((e) => e.status === EmployeeStatus.ACTIVE).length;
    const onLeaveCount = employees.filter((e) => e.status === EmployeeStatus.ON_LEAVE).length;
    const terminatedCount = employees.filter((e) => e.status === EmployeeStatus.TERMINATED).length;
    const resignedCount = employees.filter((e) => e.status === EmployeeStatus.RESIGNED).length;

    // Department breakdown
    const departmentMap: Record<string, number> = {};
    employees.forEach((e) => {
      const dept = e.department || 'General';
      departmentMap[dept] = (departmentMap[dept] || 0) + 1;
    });

    // 2. Leaves Summary (current month)
    const monthlyLeaves = await prisma.leaveRequest.findMany({
      where: {
        employee: { companyId },
        startDate: { lte: currentMonthEnd },
        endDate: { gte: currentMonthStart },
      },
      select: {
        id: true,
        leaveType: true,
        status: true,
        daysRequested: true,
      },
    });

    const totalLeaveDaysThisMonth = monthlyLeaves
      .filter((l) => l.status === LeaveStatus.APPROVED)
      .reduce((sum, l) => sum + Number(l.daysRequested || 0), 0);

    const pendingLeavesCount = monthlyLeaves.filter((l) => l.status === LeaveStatus.PENDING).length;

    // 3. Attendance Summary (Today / Recent)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todayAttendance = await prisma.attendanceRecord.findMany({
      where: {
        employee: { companyId },
        date: {
          gte: today,
          lte: todayEnd,
        },
      },
    });

    const presentToday = todayAttendance.filter((a) => a.checkIn !== null).length;
    const totalActive = activeCount;
    const attendanceRate = totalActive > 0 ? Math.round((presentToday / totalActive) * 100) : 0;

    // 4. Salary / Payroll Summary (Latest Batch or Estimated)
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const latestBatch = await prisma.payrollBatch.findFirst({
      where: { companyId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        items: true,
      },
    });

    let payrollSummary = {
      month: currentMonth,
      year: currentYear,
      status: latestBatch?.status || 'ESTIMATED',
      totalGross: 0,
      totalBasic: 0,
      totalAllowances: 0,
      totalOvertime: 0,
      totalDeductions: 0,
      totalNetPay: 0,
      wpsReadyCount: employees.filter((e) => !!e.bankIban && e.bankIban.trim().length >= 15).length,
    };

    if (latestBatch && latestBatch.items.length > 0) {
      const basic = latestBatch.items.reduce((s, i) => s + Number(i.basicSalary || 0), 0);
      const allowances = latestBatch.items.reduce(
        (s, i) =>
          s +
          Number(i.housingAllowance || 0) +
          Number(i.transportAllowance || 0) +
          Number(i.otherAllowances || 0),
        0
      );
      const ot = latestBatch.items.reduce((s, i) => s + Number(i.extraHoursPay || 0), 0);
      const deductions = latestBatch.items.reduce(
        (s, i) =>
          s +
          Number(i.absenceDeduction || 0) +
          Number(i.sickLeaveDeduction || 0) +
          Number(i.otherDeductions || 0),
        0
      );
      const net = latestBatch.items.reduce((s, i) => s + Number(i.netSalary || 0), 0);

      payrollSummary = {
        month: latestBatch.month,
        year: latestBatch.year,
        status: latestBatch.status,
        totalGross: basic + allowances + ot,
        totalBasic: basic,
        totalAllowances: allowances,
        totalOvertime: ot,
        totalDeductions: deductions,
        totalNetPay: net,
        wpsReadyCount: employees.filter((e) => !!e.bankIban && e.bankIban.trim().length >= 15).length,
      };
    } else {
      // Calculate based on current active salaries
      const activeEmps = employees.filter(
        (e) => e.status !== EmployeeStatus.TERMINATED && e.status !== EmployeeStatus.RESIGNED
      );
      const basic = activeEmps.reduce((s, e) => s + Number(e.basicSalary || 0), 0);
      const allowances = activeEmps.reduce(
        (s, e) =>
          s +
          Number(e.housingAllowance || 0) +
          Number(e.transportAllowance || 0) +
          Number(e.otherAllowances || 0),
        0
      );
      payrollSummary.totalBasic = basic;
      payrollSummary.totalAllowances = allowances;
      payrollSummary.totalGross = basic + allowances;
      payrollSummary.totalNetPay = basic + allowances;
    }

    return {
      headcount: {
        total: totalHeadcount,
        active: activeCount,
        onLeave: onLeaveCount,
        terminated: terminatedCount,
        resigned: resignedCount,
        departments: departmentMap,
      },
      leaves: {
        totalDaysThisMonth: totalLeaveDaysThisMonth,
        pendingCount: pendingLeavesCount,
      },
      attendance: {
        presentToday,
        totalActive,
        attendanceRate,
      },
      payroll: payrollSummary,
    };
  }

  /**
   * 1. Headcount Report
   */
  static async getHeadcountReport(
    companyId: string,
    filters: { department?: string; status?: string }
  ) {
    const whereClause: any = { companyId };
    if (filters.department && filters.department !== 'ALL') {
      whereClause.department = filters.department;
    }
    if (filters.status && filters.status !== 'ALL') {
      whereClause.status = filters.status as EmployeeStatus;
    }

    const employees = await prisma.employee.findMany({
      where: whereClause,
      select: {
        id: true,
        empCode: true,
        firstName: true,
        lastName: true,
        department: true,
        designation: true,
        nationality: true,
        joinDate: true,
        status: true,
        probationPeriod: true,
      },
      orderBy: { joinDate: 'desc' },
    });

    // Calculate aggregated metrics
    const departmentDistribution: Record<string, { total: number; active: number }> = {};
    const nationalityDistribution: Record<string, number> = {};
    const statusDistribution: Record<string, number> = {
      ACTIVE: 0,
      ON_LEAVE: 0,
      TERMINATED: 0,
      RESIGNED: 0,
    };

    employees.forEach((emp) => {
      // Status
      statusDistribution[emp.status] = (statusDistribution[emp.status] || 0) + 1;

      // Department
      const dept = emp.department || 'General';
      if (!departmentDistribution[dept]) {
        departmentDistribution[dept] = { total: 0, active: 0 };
      }
      departmentDistribution[dept].total += 1;
      if (emp.status === EmployeeStatus.ACTIVE) {
        departmentDistribution[dept].active += 1;
      }

      // Nationality
      const nat = emp.nationality || 'Other';
      nationalityDistribution[nat] = (nationalityDistribution[nat] || 0) + 1;
    });

    return {
      summary: {
        total: employees.length,
        active: statusDistribution['ACTIVE'] || 0,
        onLeave: statusDistribution['ON_LEAVE'] || 0,
        terminated: statusDistribution['TERMINATED'] || 0,
        resigned: statusDistribution['RESIGNED'] || 0,
      },
      departmentDistribution,
      nationalityDistribution,
      records: employees,
    };
  }

  /**
   * 2. Leave Report
   */
  static async getLeaveReport(
    companyId: string,
    filters: {
      startDate?: string;
      endDate?: string;
      leaveType?: string;
      status?: string;
      department?: string;
    }
  ) {
    const whereClause: any = {
      employee: {
        companyId,
      },
    };

    if (filters.department && filters.department !== 'ALL') {
      whereClause.employee.department = filters.department;
    }

    if (filters.leaveType && filters.leaveType !== 'ALL') {
      whereClause.leaveType = filters.leaveType as LeaveType;
    }

    if (filters.status && filters.status !== 'ALL') {
      whereClause.status = filters.status as LeaveStatus;
    }

    if (filters.startDate || filters.endDate) {
      whereClause.AND = [];
      if (filters.startDate) {
        whereClause.AND.push({
          endDate: { gte: parseISO(filters.startDate) },
        });
      }
      if (filters.endDate) {
        whereClause.AND.push({
          startDate: { lte: parseISO(filters.endDate) },
        });
      }
    }

    const leaves = await prisma.leaveRequest.findMany({
      where: whereClause,
      include: {
        employee: {
          select: {
            id: true,
            empCode: true,
            firstName: true,
            lastName: true,
            department: true,
            designation: true,
          },
        },
      },
      orderBy: { startDate: 'desc' },
    });

    const leaveTypeCounts: Record<string, number> = {};
    const leaveTypeDays: Record<string, number> = {};
    let totalDays = 0;
    let approvedDays = 0;

    leaves.forEach((l) => {
      const days = Number(l.daysRequested || 0);
      totalDays += days;
      if (l.status === LeaveStatus.APPROVED) {
        approvedDays += days;
      }
      leaveTypeCounts[l.leaveType] = (leaveTypeCounts[l.leaveType] || 0) + 1;
      leaveTypeDays[l.leaveType] = (leaveTypeDays[l.leaveType] || 0) + days;
    });

    return {
      summary: {
        totalRequests: leaves.length,
        totalDaysRequested: totalDays,
        approvedDays,
        leaveTypeCounts,
        leaveTypeDays,
      },
      records: leaves.map((l) => ({
        id: l.id,
        empCode: l.employee.empCode,
        employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
        department: l.employee.department,
        designation: l.employee.designation,
        leaveType: l.leaveType,
        startDate: l.startDate,
        endDate: l.endDate,
        daysRequested: Number(l.daysRequested),
        status: l.status,
        reason: l.reason || 'N/A',
        createdAt: l.createdAt,
      })),
    };
  }

  /**
   * 3. Attendance Report
   */
  static async getAttendanceReport(
    companyId: string,
    filters: {
      startDate?: string;
      endDate?: string;
      department?: string;
      employeeId?: string;
    }
  ) {
    const whereClause: any = {
      employee: {
        companyId,
      },
    };

    if (filters.department && filters.department !== 'ALL') {
      whereClause.employee.department = filters.department;
    }

    if (filters.employeeId && filters.employeeId !== 'ALL') {
      whereClause.employeeId = filters.employeeId;
    }

    if (filters.startDate || filters.endDate) {
      whereClause.date = {};
      if (filters.startDate) {
        whereClause.date.gte = parseISO(filters.startDate);
      }
      if (filters.endDate) {
        whereClause.date.lte = parseISO(filters.endDate);
      }
    }

    const records = await prisma.attendanceRecord.findMany({
      where: whereClause,
      include: {
        employee: {
          select: {
            id: true,
            empCode: true,
            firstName: true,
            lastName: true,
            department: true,
          },
        },
      },
      orderBy: { date: 'desc' },
      take: 500, // safety cap
    });

    let totalRegularHours = 0;
    let totalOvertimeHours = 0;
    let presentCount = 0;
    let lateCount = 0;

    const formattedRecords = records.map((r) => {
      const reg = Number(r.regularHours || 0);
      const ot = Number(r.overtimeHours || 0);
      totalRegularHours += reg;
      totalOvertimeHours += ot;

      let isPresent = false;
      let isLate = false;

      if (r.checkIn) {
        isPresent = true;
        presentCount += 1;
        // If checkIn after 08:30 AM considered late
        const checkInTime = new Date(r.checkIn);
        if (checkInTime.getHours() > 8 || (checkInTime.getHours() === 8 && checkInTime.getMinutes() > 30)) {
          isLate = true;
          lateCount += 1;
        }
      }

      return {
        id: r.id,
        date: r.date,
        empCode: r.employee.empCode,
        employeeName: `${r.employee.firstName} ${r.employee.lastName}`,
        department: r.employee.department,
        checkIn: r.checkIn,
        checkOut: r.checkOut,
        regularHours: reg,
        overtimeHours: ot,
        isRamadan: r.isRamadan,
        isHoliday: r.isHoliday,
        status: !isPresent ? 'ABSENT' : isLate ? 'LATE' : 'PRESENT',
      };
    });

    return {
      summary: {
        totalRecords: records.length,
        presentCount,
        lateCount,
        absentCount: records.length - presentCount,
        totalRegularHours: Number(totalRegularHours.toFixed(1)),
        totalOvertimeHours: Number(totalOvertimeHours.toFixed(1)),
      },
      records: formattedRecords,
    };
  }

  /**
   * 4. Salary / Payroll Report
   */
  static async getSalaryReport(
    companyId: string,
    filters: {
      month?: number;
      year?: number;
      department?: string;
    }
  ) {
    const now = new Date();
    const month = filters.month || now.getMonth() + 1;
    const year = filters.year || now.getFullYear();

    // Check if payroll batch exists for this month/year
    const batch = await prisma.payrollBatch.findUnique({
      where: {
        companyId_month_year: {
          companyId,
          month,
          year,
        },
      },
      include: {
        items: {
          include: {
            employee: {
              select: {
                id: true,
                empCode: true,
                firstName: true,
                lastName: true,
                department: true,
                designation: true,
                bankName: true,
                bankIban: true,
              },
            },
          },
        },
      },
    });

    // If batch exists, return actual batch payroll items
    if (batch && batch.items.length > 0) {
      let items = batch.items;
      if (filters.department && filters.department !== 'ALL') {
        items = items.filter((i) => i.employee.department === filters.department);
      }

      let totalBasic = 0;
      let totalHousing = 0;
      let totalTransport = 0;
      let totalOther = 0;
      let totalOvertimePay = 0;
      let totalDeductions = 0;
      let totalNetSalary = 0;
      let validIbanCount = 0;

      const formattedItems = items.map((item) => {
        const basic = Number(item.basicSalary || 0);
        const housing = Number(item.housingAllowance || 0);
        const transport = Number(item.transportAllowance || 0);
        const other = Number(item.otherAllowances || 0);
        const otPay = Number(item.extraHoursPay || 0);
        const deductions =
          Number(item.absenceDeduction || 0) +
          Number(item.sickLeaveDeduction || 0) +
          Number(item.otherDeductions || 0);
        const net = Number(item.netSalary || 0);

        totalBasic += basic;
        totalHousing += housing;
        totalTransport += transport;
        totalOther += other;
        totalOvertimePay += otPay;
        totalDeductions += deductions;
        totalNetSalary += net;

        const hasValidIban = !!item.employee.bankIban && item.employee.bankIban.trim().length >= 15;
        if (hasValidIban) validIbanCount += 1;

        return {
          id: item.id,
          empCode: item.employee.empCode,
          employeeName: `${item.employee.firstName} ${item.employee.lastName}`,
          department: item.employee.department,
          designation: item.employee.designation,
          bankName: item.employee.bankName || 'N/A',
          bankIban: item.employee.bankIban || 'Missing',
          hasValidIban,
          basicSalary: basic,
          housingAllowance: housing,
          transportAllowance: transport,
          otherAllowances: other,
          overtimePay: otPay,
          deductions,
          netSalary: net,
        };
      });

      return {
        batchInfo: {
          id: batch.id,
          month: batch.month,
          year: batch.year,
          status: batch.status,
          sifFileName: batch.sifFileName,
        },
        summary: {
          totalEmployees: items.length,
          totalBasic,
          totalHousing,
          totalTransport,
          totalOther,
          totalAllowances: totalHousing + totalTransport + totalOther,
          totalOvertimePay,
          totalDeductions,
          totalNetSalary,
          validIbanCount,
          wpsComplianceRate: items.length > 0 ? Math.round((validIbanCount / items.length) * 100) : 0,
        },
        records: formattedItems,
      };
    }

    // Otherwise, calculate live estimated compensation from Employee master
    const empWhere: any = {
      companyId,
      status: { notIn: [EmployeeStatus.TERMINATED, EmployeeStatus.RESIGNED] },
    };
    if (filters.department && filters.department !== 'ALL') {
      empWhere.department = filters.department;
    }

    const activeEmployees = await prisma.employee.findMany({
      where: empWhere,
      select: {
        id: true,
        empCode: true,
        firstName: true,
        lastName: true,
        department: true,
        designation: true,
        bankName: true,
        bankIban: true,
        basicSalary: true,
        housingAllowance: true,
        transportAllowance: true,
        otherAllowances: true,
      },
      orderBy: { empCode: 'asc' },
    });

    let totalBasic = 0;
    let totalHousing = 0;
    let totalTransport = 0;
    let totalOther = 0;
    let totalNetSalary = 0;
    let validIbanCount = 0;

    const formattedRecords = activeEmployees.map((e) => {
      const basic = Number(e.basicSalary || 0);
      const housing = Number(e.housingAllowance || 0);
      const transport = Number(e.transportAllowance || 0);
      const other = Number(e.otherAllowances || 0);
      const net = basic + housing + transport + other;

      totalBasic += basic;
      totalHousing += housing;
      totalTransport += transport;
      totalOther += other;
      totalNetSalary += net;

      const hasValidIban = !!e.bankIban && e.bankIban.trim().length >= 15;
      if (hasValidIban) validIbanCount += 1;

      return {
        id: e.id,
        empCode: e.empCode,
        employeeName: `${e.firstName} ${e.lastName}`,
        department: e.department,
        designation: e.designation,
        bankName: e.bankName || 'N/A',
        bankIban: e.bankIban || 'Missing',
        hasValidIban,
        basicSalary: basic,
        housingAllowance: housing,
        transportAllowance: transport,
        otherAllowances: other,
        overtimePay: 0,
        deductions: 0,
        netSalary: net,
      };
    });

    return {
      batchInfo: {
        id: null,
        month,
        year,
        status: 'ESTIMATED (Live Profile Data)',
        sifFileName: null,
      },
      summary: {
        totalEmployees: activeEmployees.length,
        totalBasic,
        totalHousing,
        totalTransport,
        totalOther,
        totalAllowances: totalHousing + totalTransport + totalOther,
        totalOvertimePay: 0,
        totalDeductions: 0,
        totalNetSalary,
        validIbanCount,
        wpsComplianceRate:
          activeEmployees.length > 0 ? Math.round((validIbanCount / activeEmployees.length) * 100) : 0,
      },
      records: formattedRecords,
    };
  }

  /**
   * 5. Employee Master Report
   */
  static async getEmployeeReport(
    companyId: string,
    filters: {
      department?: string;
      status?: string;
      nationality?: string;
      search?: string;
    }
  ) {
    const whereClause: any = { companyId };

    if (filters.department && filters.department !== 'ALL') {
      whereClause.department = filters.department;
    }
    if (filters.status && filters.status !== 'ALL') {
      whereClause.status = filters.status as EmployeeStatus;
    }
    if (filters.nationality && filters.nationality !== 'ALL') {
      whereClause.nationality = filters.nationality;
    }
    if (filters.search) {
      whereClause.OR = [
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
        { empCode: { contains: filters.search, mode: 'insensitive' } },
        { qidNumber: { contains: filters.search, mode: 'insensitive' } },
        { passportNumber: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const employees = await prisma.employee.findMany({
      where: whereClause,
      include: {
        documents: {
          select: {
            docType: true,
            expiryDate: true,
          },
        },
      },
      orderBy: { empCode: 'asc' },
    });

    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    let expiringQidCount = 0;
    let activeBankCount = 0;

    const formattedRecords = employees.map((emp) => {
      const basic = Number(emp.basicSalary || 0);
      const housing = Number(emp.housingAllowance || 0);
      const transport = Number(emp.transportAllowance || 0);
      const other = Number(emp.otherAllowances || 0);
      const gross = basic + housing + transport + other;

      const qidDoc = emp.documents.find((d) => d.docType === DocType.QID);
      const passportDoc = emp.documents.find((d) => d.docType === DocType.PASSPORT);

      const qidExpiry = qidDoc?.expiryDate || null;
      const passportExpiry = passportDoc?.expiryDate || null;

      const isQidExpiringSoon = qidExpiry ? qidExpiry <= thirtyDaysFromNow : false;
      if (isQidExpiringSoon) expiringQidCount += 1;

      const hasBank = !!emp.bankIban && emp.bankIban.trim().length >= 15;
      if (hasBank) activeBankCount += 1;

      return {
        id: emp.id,
        empCode: emp.empCode,
        firstName: emp.firstName,
        lastName: emp.lastName,
        fullName: `${emp.firstName} ${emp.lastName}`,
        qidNumber: emp.qidNumber,
        passportNumber: emp.passportNumber,
        nationality: emp.nationality,
        department: emp.department,
        designation: emp.designation,
        joinDate: emp.joinDate,
        status: emp.status,
        phone: emp.phone || 'N/A',
        basicSalary: basic,
        totalAllowances: housing + transport + other,
        grossSalary: gross,
        bankName: emp.bankName || 'N/A',
        bankIban: emp.bankIban || 'Missing',
        qidExpiryDate: qidExpiry,
        passportExpiryDate: passportExpiry,
        isQidExpiringSoon,
      };
    });

    return {
      summary: {
        totalRecords: employees.length,
        activeCount: employees.filter((e) => e.status === EmployeeStatus.ACTIVE).length,
        expiringQidCount,
        activeBankCount,
      },
      records: formattedRecords,
    };
  }
}
