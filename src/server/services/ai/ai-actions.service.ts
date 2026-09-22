import { prisma } from '../../lib/prisma';
// =============================================================================
// AI Actions Service — Safe Write-Action Bridge
// All write operations execute through existing validated Prisma service methods.
// NO raw INSERT/UPDATE/DELETE SQL is ever generated.
// =============================================================================

import { PrismaClient } from '@prisma/client';
import { OvertimeService } from '../overtime.service';
import { LeaveService } from '../leave.service';



// ---------------------------------------------------------------------------
// Structured Action Result
// ---------------------------------------------------------------------------
export interface ActionResult {
  success: boolean;
  summary: string;
  data?: any;
  error?: string;
}

// ---------------------------------------------------------------------------
// Employee Resolver
// Resolves a free-text employee identifier (name or empCode) → Employee record.
// Tries: exact empCode → first name contains → last name contains → full name split.
// ---------------------------------------------------------------------------
async function resolveEmployee(companyId: string, identifier: string) {
  const normalized = identifier.trim();
  const parts = normalized.split(/\s+/);
  const firstName = parts[0] ?? normalized;
  const lastName = parts.slice(1).join(' ') || normalized;

  return prisma.employee.findFirst({
    where: {
      companyId,
      OR: [
        { empCode: { equals: normalized, mode: 'insensitive' } },
        // Full name match (first + last)
        {
          AND: [
            { firstName: { contains: firstName, mode: 'insensitive' } },
            { lastName: { contains: lastName, mode: 'insensitive' } },
          ],
        },
        // Single-word search — search in both first and last
        { firstName: { contains: normalized, mode: 'insensitive' } },
        { lastName: { contains: normalized, mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      empCode: true,
      basicSalary: true,
      department: true,
    },
  });
}

// ---------------------------------------------------------------------------
// Shift Resolver
// Resolves a shift name or ID → Shift record scoped to the company.
// ---------------------------------------------------------------------------
async function resolveShift(companyId: string, shiftNameOrId: string) {
  return prisma.shift.findFirst({
    where: {
      companyId,
      OR: [
        { id: shiftNameOrId },
        { name: { contains: shiftNameOrId, mode: 'insensitive' } },
      ],
    },
  });
}

// =============================================================================
// PUBLIC ACTION HANDLERS
// =============================================================================

export class AIActionsService {
  // ---------------------------------------------------------------------------
  // logOvertimeAction
  // Logs an overtime record via OvertimeService (enforces Art. 74 2-hr rule).
  // ---------------------------------------------------------------------------
  static async executeLogOvertime(
    companyId: string,
    actorId: string,
    args: {
      employeeCodeOrName: string;
      date: string;
      hours: number;
      rateType: 'DAY_REGULAR' | 'NIGHT_WEEKEND';
      reason: string;
    },
  ): Promise<ActionResult> {
    // 1. Resolve employee
    const employee = await resolveEmployee(companyId, args.employeeCodeOrName);
    if (!employee) {
      return {
        success: false,
        summary: '',
        error:
          `No active employee found matching **"${args.employeeCodeOrName}"** in this company. ` +
          `Please verify the name spelling or use the Employee Code (e.g., EMP-001).`,
      };
    }

    // 2. Validate hours range
    const hours = Number(args.hours);
    if (isNaN(hours) || hours <= 0 || hours > 10) {
      return {
        success: false,
        summary: '',
        error: `Invalid hours value: **${args.hours}**. Overtime hours must be between 0.5 and 10.`,
      };
    }

    // 3. Delegate to OvertimeService (which enforces Art. 74 limit internally)
    try {
      const record = await OvertimeService.logOvertime(companyId, {
        employeeId: employee.id,
        date: args.date,
        hours,
        rateType: args.rateType,
        reason: args.reason,
      });

      const multiplierLabel = args.rateType === 'DAY_REGULAR' ? '1.25×' : '1.50×';
      const amount = Number(record.totalAmount).toFixed(2);

      return {
        success: true,
        summary:
          `✅ Overtime logged successfully!\n` +
          `- **Employee**: ${employee.firstName} ${employee.lastName} (${employee.empCode})\n` +
          `- **Date**: ${args.date}\n` +
          `- **Hours**: ${hours} hrs at ${multiplierLabel} (${args.rateType.replace('_', ' ')})\n` +
          `- **OT Amount**: **QAR ${amount}**\n` +
          `- **Status**: PENDING approval`,
        data: record,
      };
    } catch (err: any) {
      return {
        success: false,
        summary: '',
        error: err.message,
      };
    }
  }

  // ---------------------------------------------------------------------------
  // updateLeaveStatusAction
  // Approves or rejects a leave request.
  // Resolves by leaveRequestId (precise) OR by employee name → latest PENDING leave.
  // ---------------------------------------------------------------------------
  static async executeUpdateLeaveStatus(
    companyId: string,
    actorId: string,
    args: {
      employeeCodeOrName?: string;
      leaveRequestId?: string;
      action: 'APPROVE' | 'REJECT';
      reason?: string;
    },
  ): Promise<ActionResult> {
    const action = args.action?.toUpperCase() as 'APPROVE' | 'REJECT';

    if (!['APPROVE', 'REJECT'].includes(action)) {
      return {
        success: false,
        summary: '',
        error: `Invalid action "${args.action}". Must be APPROVE or REJECT.`,
      };
    }

    let leaveId = args.leaveRequestId;
    let employeeLabel = '';

    // If no ID → resolve by employee name → find latest PENDING leave
    if (!leaveId) {
      if (!args.employeeCodeOrName) {
        return {
          success: false,
          summary: '',
          error: 'Please provide either a leave request ID or an employee name.',
        };
      }

      const employee = await resolveEmployee(companyId, args.employeeCodeOrName);
      if (!employee) {
        return {
          success: false,
          summary: '',
          error: `No employee found matching **"${args.employeeCodeOrName}"**.`,
        };
      }
      employeeLabel = `${employee.firstName} ${employee.lastName} (${employee.empCode})`;

      const pendingLeave = await prisma.leaveRequest.findFirst({
        where: { employeeId: employee.id, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
        select: { id: true, leaveType: true, startDate: true, endDate: true, daysRequested: true },
      });

      if (!pendingLeave) {
        return {
          success: false,
          summary: '',
          error:
            `No **PENDING** leave request found for **${employeeLabel}**. ` +
            `The employee may have no pending requests, or it was already processed.`,
        };
      }
      leaveId = pendingLeave.id;
    }

    // 3. Execute status update
    try {
      const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
      const updated = await LeaveService.updateStatus(
        companyId,
        leaveId,
        newStatus,
        args.reason,
        actorId,
      );

      const statusIcon = action === 'APPROVE' ? '✅' : '❌';
      const label = employeeLabel || `Leave ID: ${leaveId}`;

      return {
        success: true,
        summary:
          `${statusIcon} Leave request **${action === 'APPROVE' ? 'APPROVED' : 'REJECTED'}** successfully!\n` +
          `- **Employee**: ${label}\n` +
          `- **Leave ID**: ${leaveId}\n` +
          (args.reason ? `- **Reason**: ${args.reason}\n` : '') +
          `- **New Status**: **${newStatus}**`,
        data: updated,
      };
    } catch (err: any) {
      return { success: false, summary: '', error: err.message };
    }
  }

  // ---------------------------------------------------------------------------
  // assignShiftAction
  // Assigns (or upserts) a duty shift for an employee on a given date.
  // Also supports marking a day as Off Day.
  // ---------------------------------------------------------------------------
  static async executeAssignShift(
    companyId: string,
    args: {
      employeeCodeOrName: string;
      shiftNameOrId?: string;
      date: string;
      isOffDay?: boolean;
    },
  ): Promise<ActionResult> {
    // 1. Resolve employee
    const employee = await resolveEmployee(companyId, args.employeeCodeOrName);
    if (!employee) {
      return {
        success: false,
        summary: '',
        error: `No employee found matching **"${args.employeeCodeOrName}"**.`,
      };
    }

    const assignDate = new Date(args.date);
    if (isNaN(assignDate.getTime())) {
      return { success: false, summary: '', error: `Invalid date: "${args.date}". Use YYYY-MM-DD format.` };
    }

    const empLabel = `${employee.firstName} ${employee.lastName} (${employee.empCode})`;

    // 2. Off-day assignment
    if (args.isOffDay) {
      const assignment = await prisma.shiftAssignment.upsert({
        where: { employeeId_date: { employeeId: employee.id, date: assignDate } },
        update: { shiftId: null, isOffDay: true },
        create: { employeeId: employee.id, shiftId: null, date: assignDate, isOffDay: true },
      });

      return {
        success: true,
        summary:
          `✅ **${empLabel}** has been marked as **OFF DAY** on **${args.date}**.`,
        data: assignment,
      };
    }

    // 3. Shift assignment — resolve shift first
    if (!args.shiftNameOrId) {
      return {
        success: false,
        summary: '',
        error: `Please provide a shift name or ID (e.g., "Morning", "Evening", "Night").`,
      };
    }

    const shift = await resolveShift(companyId, args.shiftNameOrId);
    if (!shift) {
      // List available shifts for guidance
      const available = await prisma.shift.findMany({
        where: { companyId },
        select: { name: true },
      });
      const shiftList = available.map(s => `"${s.name}"`).join(', ') || 'None configured';

      return {
        success: false,
        summary: '',
        error:
          `No shift found matching **"${args.shiftNameOrId}"**. ` +
          `Available shifts: ${shiftList}.`,
      };
    }

    // 4. Upsert the assignment
    const assignment = await prisma.shiftAssignment.upsert({
      where: { employeeId_date: { employeeId: employee.id, date: assignDate } },
      update: { shiftId: shift.id, isOffDay: false },
      create: { employeeId: employee.id, shiftId: shift.id, date: assignDate, isOffDay: false },
      include: { shift: true },
    });

    return {
      success: true,
      summary:
        `✅ **${(assignment as any).shift?.name}** shift assigned to **${empLabel}** on **${args.date}**.\n` +
        `- **Shift hours**: ${shift.startTime} – ${shift.endTime}`,
      data: assignment,
    };
  }
}
