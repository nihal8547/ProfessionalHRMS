import { prisma } from '../../lib/prisma';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../../middlewares/error.middleware';



// Only allow specific read-only methods
type AllowedMethod = 'findMany' | 'findFirst' | 'count' | 'aggregate' | 'groupBy';

export class DBQueryService {
  /**
   * Safe execution of Prisma queries with Tenant Isolation and Permission Scoping.
   */
  public static async executeReadOnlyQuery(
    modelName: string,
    method: string,
    queryArgs: any = {},
    user: any
  ) {
    if (!user || !user.companyId) {
      throw new AppError('Unauthorized: Missing tenant context', 401);
    }

    const allowedMethods: AllowedMethod[] = ['findMany', 'findFirst', 'count', 'aggregate', 'groupBy'];
    
    if (!allowedMethods.includes(method as AllowedMethod)) {
      throw new AppError(`AI Execution Blocked: Method '${method}' is not permitted. Only read-only operations are allowed.`, 403);
    }

    // Dynamic model access
    const prismaModel = (prisma as any)[modelName];
    if (!prismaModel) {
      throw new AppError(`AI Execution Blocked: Model '${modelName}' does not exist.`, 400);
    }

    // --- PERMISSION SCOPING ---
    // Note: In a production app, fetch the user's role permissions and map them.
    // For this implementation, we simulate checking a basic mapping.
    // Example: if modelName === 'payroll', check if user has 'payroll:read'
    const restrictedModels = ['payroll', 'payrollItem', 'overtimeRecord', 'finalSettlement'];
    
    if (restrictedModels.includes(modelName)) {
      // Basic check: only SUPER_ADMIN, HR_MANAGER, and maybe LINE_MANAGER can view sensitive payroll/overtime by default
      const role = user.role?.name || 'EMPLOYEE';
      if (!['SUPER_ADMIN', 'HR_MANAGER'].includes(role)) {
         throw new AppError(`AI Execution Blocked: User lacks permission to query model '${modelName}'.`, 403);
      }
    }

    // --- TENANT ISOLATION ---
    // Forcefully inject the companyId filter to prevent cross-tenant queries.
    // Ensure the queryArgs always has a valid 'where' clause scoped to the company.
    
    // Most models in our schema have a direct `companyId` (e.g. Employee, Payroll, Shift).
    // Some models like AttendanceRecord or LeaveRequest belong to an Employee, which belongs to a Company.
    // The AI might output generic where clauses; we MUST override/merge with tenant filter.
    
    const modelsWithDirectCompanyId = [
      'companyDocument', 'user', 'role', 'employee', 'payroll', 'biometricDevice',
      'emailSetting', 'shift', 'rolePermission', 'candidate', 'companyAsset',
      'jobVacancy', 'reportTemplate', 'performanceTemplate', 'alertNotification'
    ];
    
    const modelsWithEmployeeCompanyId = [
      'employeeDocument', 'attendanceRecord', 'leaveRequest', 'payrollItem',
      'finalSettlement', 'employeeLoan', 'expenseClaim', 'companyAsset',
      'issuedLetter', 'rawAttendanceLog', 'shiftAssignment', 'overtimeRecord',
      'disciplinaryAction', 'performanceAppraisal', 'offboardingRecord', 'flightTicket'
    ];

    queryArgs.where = queryArgs.where || {};

    if (modelsWithDirectCompanyId.includes(modelName)) {
      queryArgs.where.companyId = user.companyId;
    } else if (modelsWithEmployeeCompanyId.includes(modelName)) {
      // If querying related tables, force the employee's companyId
      queryArgs.where.employee = {
        ...queryArgs.where.employee,
        companyId: user.companyId
      };
    } else if (modelName === 'company') {
       queryArgs.where.id = user.companyId;
    } else {
       // If it's a completely unrelated table without company mapping (like some junction tables),
       // it's safer to deny or handle it explicitly.
       throw new AppError(`AI Execution Blocked: Tenant isolation rule missing for model '${modelName}'.`, 403);
    }

    // --- EXECUTION ---
    try {
      const result = await prismaModel[method](queryArgs);
      return result;
    } catch (error: any) {
      throw new AppError(`AI DB Execution Error: ${error.message}`, 400);
    }
  }

  /**
   * Returns a minimized schema representation for the LLM to understand what it can query.
   */
  public static getPrismaSchemaContext() {
    // We provide a JSON representation of the schema for the LLM to understand the database structure.
    return `
      Available Prisma Models and Key Relations:
      
      - employee: { id, empCode, firstName, lastName, department, basicSalary, status, joinDate, qidNumber, nationality }
      - leaveRequest: { id, employeeId, leaveType, status, startDate, endDate, daysRequested, employee: { ... } }
      - attendanceRecord: { id, employeeId, date, checkIn, checkOut, regularHours, overtimeHours, isLate, isHoliday }
      - payroll: { id, month, year, status }
      - payrollItem: { id, payrollId, employeeId, basicSalary, allowances, deductions, netSalary }
      - overtimeRecord: { id, employeeId, date, hours, rateType, totalAmount, status }
      - shift: { id, name, startTime, endTime }
      - candidate: { id, firstName, lastName, appliedPosition, status }

      Notes:
      1. Always use 'where', 'select', 'orderBy', or 'include' arguments for 'findMany'.
      2. Dates must be standard ISO-8601 strings if filtering by date.
    `;
  }
}
