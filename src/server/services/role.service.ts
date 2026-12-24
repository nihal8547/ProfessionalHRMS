import { prisma } from '../lib/prisma';

export const DEFAULT_EMPLOYEE_PERMISSIONS: { module: string; action: string }[] = [
  { module: 'dashboard', action: 'read' },
  { module: 'employees', action: 'read' },
  { module: 'attendance', action: 'read' },
  { module: 'attendance', action: 'write' },
  { module: 'overtime', action: 'read' },
  { module: 'overtime', action: 'write' },
  { module: 'leaves', action: 'read' },
  { module: 'leaves', action: 'write' },
  { module: 'performance', action: 'read' },
  { module: 'payroll', action: 'read' },
  { module: 'loans', action: 'read' },
  { module: 'loans', action: 'write' },
  { module: 'expenses', action: 'read' },
  { module: 'expenses', action: 'write' },
  { module: 'documents', action: 'read' },
  { module: 'letters', action: 'read' },
  { module: 'letters', action: 'write' },
];

export class RoleService {
  /**
   * Ensures default roles (Super Admin and Employee) exist for a company.
   * If Employee role doesn't exist, it creates it with basic self-service permissions.
   */
  public static async ensureDefaultRoles(companyId: string, tx: any = prisma) {
    if (!companyId) return null;

    // 1. Ensure Super Admin role exists
    let adminRole = await tx.role.findFirst({
      where: { companyId, name: 'Super Admin' }
    });

    if (!adminRole) {
      adminRole = await tx.role.create({
        data: {
          companyId,
          name: 'Super Admin',
          description: 'Full workspace administration access',
          isSystem: true,
        }
      });
    }

    // 2. Ensure Employee role exists
    let employeeRole = await tx.role.findFirst({
      where: {
        companyId,
        name: 'Employee'
      },
      include: {
        permissions: true
      }
    });

    if (!employeeRole) {
      employeeRole = await tx.role.create({
        data: {
          companyId,
          name: 'Employee',
          description: 'Default role for employees with basic self-service access',
          isSystem: true,
          permissions: {
            create: DEFAULT_EMPLOYEE_PERMISSIONS
          }
        },
        include: {
          permissions: true
        }
      });
    } else if (employeeRole.permissions.length === 0) {
      // If Employee role exists but has no permissions yet, seed default basic permissions
      for (const perm of DEFAULT_EMPLOYEE_PERMISSIONS) {
        await tx.rolePermission.upsert({
          where: {
            roleId_module_action: {
              roleId: employeeRole.id,
              module: perm.module,
              action: perm.action
            }
          },
          create: {
            roleId: employeeRole.id,
            module: perm.module,
            action: perm.action
          },
          update: {}
        });
      }
    }

    return employeeRole;
  }

  /**
   * Gets or creates the default Employee role for a given company.
   */
  public static async getDefaultEmployeeRole(companyId: string, tx: any = prisma) {
    return await this.ensureDefaultRoles(companyId, tx);
  }
}

