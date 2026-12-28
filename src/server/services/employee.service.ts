import { prisma } from '../lib/prisma';
import { PrismaClient, EmployeeStatus, Prisma } from '@prisma/client';
import { addDays } from 'date-fns';
import { AppError } from '../middlewares/error.middleware';
import bcrypt from 'bcryptjs';
import { RoleService } from './role.service';



export class EmployeeService {
  public static async getEmployees(companyId: string, query: { page?: string, limit?: string, search?: string, status?: EmployeeStatus }) {
    const page = parseInt(query.page || '1');
    const limit = parseInt(query.limit || '10');
    const skip = (page - 1) * limit;

    const where: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId) ? {} : { companyId };
    
    // Developer accounts must never appear in employee lists
    where.NOT = [
      { user: { email: { in: ['admin@webbea.qa', 'developer@webbea.qa'] } } }
    ];
    
    if (query.status) {
      where.status = query.status;
    }
    
    if (query.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { qidNumber: { contains: query.search } },
        { empCode: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [employees, total] = await prisma.$transaction([
      prisma.employee.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          empCode: true,
          firstName: true,
          lastName: true,
          qidNumber: true,
          passportNumber: true,
          status: true,
          joinDate: true,
          nationality: true,
          department: true,
          designation: true,
          employeeCategory: true,
          profileImageUrl: true,
          phone: true,
          basicSalary: true,
          housingAllowance: true,
          transportAllowance: true,
          otherAllowances: true,
          bankName: true,
          bankIban: true,
          user: {
            select: {
              id: true,
              email: true,
              roleId: true,
            }
          },
          documents: {
            select: {
              id: true,
              docType: true,
              expiryDate: true,
              documentUrl: true,
            }
          }
        }
      }),
      prisma.employee.count({ where })
    ]);

    return {
      data: employees,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  public static async createEmployee(companyId: string, data: any) {
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      throw new AppError('Company not found or invalid registration link.', 404);
    }

    const { 
      documents, createLogin, email, password, roleId, 
      qidExpiry, passportExpiry, role, confirmPassword, ...employeeData 
    } = data;

    const empCode = employeeData.empCode || `EMP-${Math.floor(10000 + Math.random() * 90000)}`;
    const qidNumber = employeeData.qidNumber;

    // Check if employee with qid or empCode already exists in this company
    const exists = await prisma.employee.findFirst({
      where: {
        companyId,
        OR: [
          ...(qidNumber ? [{ qidNumber }] : []),
          { empCode }
        ]
      }
    });

    if (exists) {
      throw new AppError('Employee with this QID or Employee Code already exists in this company', 400);
    }

    const cleanEmail = email ? email.toLowerCase().trim() : null;

    if (createLogin) {
      if (!cleanEmail || !password) {
        throw new AppError('Email and Password are required to create a login account', 400);
      }
      const existingUser = await prisma.user.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } }
      });
      if (existingUser) {
        throw new AppError('User with this email already exists', 400);
      }
    }

    const cleanEmployeeData: Prisma.EmployeeUncheckedCreateInput = {
      companyId,
      empCode,
      firstName: employeeData.firstName || '',
      lastName: employeeData.lastName || '',
      qidNumber: qidNumber || '',
      passportNumber: employeeData.passportNumber || '',
      nationality: employeeData.nationality || 'Unknown',
      department: employeeData.department || 'General',
      designation: employeeData.designation || 'Employee',
      phone: employeeData.phone || null,
      joinDate: employeeData.joinDate ? new Date(employeeData.joinDate) : new Date(),
      probationPeriod: employeeData.probationPeriod ? Number(employeeData.probationPeriod) : 180,
      basicSalary: Number(employeeData.basicSalary) || 0,
      housingAllowance: Number(employeeData.housingAllowance) || 0,
      transportAllowance: Number(employeeData.transportAllowance) || 0,
      otherAllowances: Number(employeeData.otherAllowances) || 0,
      bankName: employeeData.bankName || null,
      bankIban: employeeData.bankIban || null,
      profileImageUrl: employeeData.profileImageUrl || null,
      status: employeeData.status || 'ACTIVE',
      employeeCategory: employeeData.employeeCategory || 'Office',
      customLeaveBalance: employeeData.customLeaveBalance !== undefined && employeeData.customLeaveBalance !== null && employeeData.customLeaveBalance !== '' ? Number(employeeData.customLeaveBalance) : null,
      annualLeaveDays: employeeData.annualLeaveDays !== undefined && employeeData.annualLeaveDays !== null && employeeData.annualLeaveDays !== '' ? Number(employeeData.annualLeaveDays) : 30,
      leaveBalanceAsOf: employeeData.leaveBalanceAsOf ? new Date(employeeData.leaveBalanceAsOf) : (employeeData.customLeaveBalance !== undefined && employeeData.customLeaveBalance !== null && employeeData.customLeaveBalance !== '' ? new Date() : null),
      leaveBalanceRemarks: employeeData.leaveBalanceRemarks || null,
    };

    return prisma.$transaction(async (tx) => {
      let userId: string | undefined = undefined;
      
      if (createLogin && cleanEmail && password) {
        let assignedRoleId = roleId || null;
        if (!assignedRoleId) {
          const defaultRole = await RoleService.getDefaultEmployeeRole(companyId, tx);
          if (defaultRole) {
            assignedRoleId = defaultRole.id;
          }
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await tx.user.create({
          data: {
            companyId,
            email: cleanEmail,
            password: hashedPassword,
            roleId: assignedRoleId,
            name: `${cleanEmployeeData.firstName} ${cleanEmployeeData.lastName}`.trim() || null,
          }
        });
        userId = user.id;
      }

      const validDocs = Array.isArray(documents)
        ? documents
            .filter((d: any) => d && d.docType && d.documentUrl)
            .map((d: any) => ({
              docType: d.docType as any,
              title: d.title || null,
              documentUrl: d.documentUrl,
              expiryDate: d.expiryDate ? new Date(d.expiryDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
            }))
        : [];

      const employee = await tx.employee.create({
        data: {
          ...cleanEmployeeData,
          userId,
          documents: validDocs.length > 0 ? {
            create: validDocs
          } : undefined
        },
        include: { documents: true, user: { select: { id: true, email: true, roleId: true } } }
      });
      return employee;
    });
  }

  public static async getEmployeeById(companyId: string, id: string) {
    const whereClause: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId)
      ? { id }
      : { id, companyId };
    const employee = await prisma.employee.findFirst({
      where: whereClause,
      include: {
        user: { select: { id: true, email: true, roleId: true } },
        documents: true,
        leaveRequests: {
          orderBy: { startDate: 'desc' }
        },
        payrolls: {
          include: { batch: true },
          orderBy: { createdAt: 'desc' }
        },
        performanceAppraisals: true,
        assets: true,
        loans: true,
        expenseClaims: true,
        attendances: {
          orderBy: { date: 'desc' },
          take: 30
        },
        overtimeRecords: {
          orderBy: { date: 'desc' },
          take: 30
        },
        disciplinaryActions: true,
        issuedLetters: true
      }
    });

    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    return employee;
  }

  public static async deleteEmployee(companyId: string, id: string) {
    const whereClause: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId)
      ? { id }
      : { id, companyId };
    const employee = await prisma.employee.findFirst({ where: whereClause });
    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    return prisma.$transaction(async (tx) => {
      // 1. Delete associated PayrollItem records
      await tx.payrollItem.deleteMany({ where: { employeeId: id } });

      // 2. Clear employee reference from RawAttendanceLog
      await tx.rawAttendanceLog.updateMany({
        where: { employeeId: id },
        data: { employeeId: null }
      });

      // 3. Clear employee reference from CompanyAsset
      await tx.companyAsset.updateMany({
        where: { employeeId: id },
        data: { employeeId: null, status: 'RETURNED' }
      });

      // 4. Delete associated user login account if one exists
      if (employee.userId) {
        await tx.employee.update({
          where: { id },
          data: { userId: null }
        });
        await tx.user.delete({ where: { id: employee.userId } }).catch(() => {});
      }

      // 5. Delete the employee record (which cascades documents, attendance, leaves, loans, etc.)
      return tx.employee.delete({ where: { id } });
    });
  }

  public static async updateEmployee(companyId: string, id: string, data: any) {
    const whereClause: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId)
      ? { id }
      : { id, companyId };
    const employee = await prisma.employee.findFirst({ where: whereClause });
    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    const { 
      documents, createLogin, email, password, roleId, 
      qidExpiry, passportExpiry, role, removedDocumentIds, ...employeeData 
    } = data;

    if (employeeData.joinDate) {
      employeeData.joinDate = new Date(employeeData.joinDate);
    }

    if (documents && documents.length > 0) {
      for (const doc of documents) {
        if (doc.id) {
          // A saved extra paper that got a new name or picture
          await prisma.employeeDocument.updateMany({
            where: { id: doc.id, employeeId: id },
            data: { title: doc.title, documentUrl: doc.documentUrl }
          });
        } else if (doc.docType === 'OTHER') {
          // Extra papers have no end date of their own, so they get the same one as on a new person
          await prisma.employeeDocument.create({
            data: {
              employeeId: id,
              docType: doc.docType,
              documentUrl: doc.documentUrl,
              expiryDate: doc.expiryDate ? new Date(doc.expiryDate) : addDays(new Date(), 365),
              title: doc.title
            }
          });
        } else if (doc.expiryDate) {
          const existing = await prisma.employeeDocument.findFirst({
            where: { employeeId: id, docType: doc.docType }
          });
          if (existing) {
            await prisma.employeeDocument.update({
              where: { id: existing.id },
              data: {
                documentUrl: doc.documentUrl !== 'pending' ? doc.documentUrl : existing.documentUrl,
                expiryDate: new Date(doc.expiryDate),
                title: doc.title || existing.title
              }
            });
          } else {
            await prisma.employeeDocument.create({
              data: {
                employeeId: id,
                docType: doc.docType,
                documentUrl: doc.documentUrl,
                expiryDate: new Date(doc.expiryDate),
                title: doc.title
              }
            });
          }
        }
      }
    }

    if (removedDocumentIds?.length) {
      await prisma.employeeDocument.deleteMany({
        where: { id: { in: removedDocumentIds }, employeeId: id }
      });
    }

    const cleanUpdateData: Prisma.EmployeeUpdateInput = {};
    if (employeeData.empCode !== undefined && typeof employeeData.empCode === 'string' && employeeData.empCode.trim()) {
      const trimmedCode = employeeData.empCode.trim();
      if (trimmedCode !== employee.empCode) {
        const existing = await prisma.employee.findFirst({
          where: {
            companyId: employee.companyId,
            empCode: trimmedCode,
            id: { not: id }
          }
        });
        if (existing) {
          throw new AppError(`Employee ID '${trimmedCode}' is already in use by another employee`, 400);
        }
        cleanUpdateData.empCode = trimmedCode;
      }
    }
    if (employeeData.firstName !== undefined) cleanUpdateData.firstName = employeeData.firstName;
    if (employeeData.lastName !== undefined) cleanUpdateData.lastName = employeeData.lastName;
    if (employeeData.qidNumber !== undefined) cleanUpdateData.qidNumber = employeeData.qidNumber;
    if (employeeData.passportNumber !== undefined) cleanUpdateData.passportNumber = employeeData.passportNumber;
    if (employeeData.nationality !== undefined) cleanUpdateData.nationality = employeeData.nationality;
    if (employeeData.department !== undefined) cleanUpdateData.department = employeeData.department;
    if (employeeData.designation !== undefined) cleanUpdateData.designation = employeeData.designation;
    if (employeeData.phone !== undefined) cleanUpdateData.phone = employeeData.phone || null;
    if (employeeData.joinDate !== undefined) cleanUpdateData.joinDate = new Date(employeeData.joinDate);
    if (employeeData.probationPeriod !== undefined) cleanUpdateData.probationPeriod = Number(employeeData.probationPeriod);
    if (employeeData.basicSalary !== undefined) cleanUpdateData.basicSalary = Number(employeeData.basicSalary) || 0;
    if (employeeData.housingAllowance !== undefined) cleanUpdateData.housingAllowance = Number(employeeData.housingAllowance) || 0;
    if (employeeData.transportAllowance !== undefined) cleanUpdateData.transportAllowance = Number(employeeData.transportAllowance) || 0;
    if (employeeData.otherAllowances !== undefined) cleanUpdateData.otherAllowances = Number(employeeData.otherAllowances) || 0;
    if (employeeData.bankName !== undefined) cleanUpdateData.bankName = employeeData.bankName || null;
    if (employeeData.bankIban !== undefined) cleanUpdateData.bankIban = employeeData.bankIban || null;
    if (employeeData.profileImageUrl !== undefined) cleanUpdateData.profileImageUrl = employeeData.profileImageUrl || null;
    if (employeeData.status !== undefined) cleanUpdateData.status = employeeData.status;
    if (employeeData.employeeCategory !== undefined) cleanUpdateData.employeeCategory = employeeData.employeeCategory;
    if (employeeData.customLeaveBalance !== undefined) {
      cleanUpdateData.customLeaveBalance = (employeeData.customLeaveBalance === null || employeeData.customLeaveBalance === '') ? null : Number(employeeData.customLeaveBalance);
      if (cleanUpdateData.customLeaveBalance !== null && !employeeData.leaveBalanceAsOf) {
        cleanUpdateData.leaveBalanceAsOf = new Date();
      }
    }
    if (employeeData.annualLeaveDays !== undefined) cleanUpdateData.annualLeaveDays = Number(employeeData.annualLeaveDays);
    if (employeeData.leaveBalanceAsOf !== undefined) cleanUpdateData.leaveBalanceAsOf = employeeData.leaveBalanceAsOf ? new Date(employeeData.leaveBalanceAsOf) : null;
    if (employeeData.leaveBalanceRemarks !== undefined) cleanUpdateData.leaveBalanceRemarks = employeeData.leaveBalanceRemarks || null;

    if (employee.userId) {
      const userUpdateData: any = {};
      if (email) userUpdateData.email = email;
      if (password) userUpdateData.password = await bcrypt.hash(password, 10);
      if (roleId) userUpdateData.roleId = roleId;
      if (Object.keys(userUpdateData).length > 0) {
        await prisma.user.update({
          where: { id: employee.userId },
          data: userUpdateData
        });
      }
    } else if (createLogin && email && password) {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new AppError('A user account with this email already exists', 400);
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          companyId: employee.companyId,
          roleId: roleId || undefined
        }
      });
      cleanUpdateData.user = { connect: { id: newUser.id } };
    }

    return prisma.employee.update({
      where: { id },
      data: cleanUpdateData
    });
  }

  public static async addDocument(companyId: string, employeeId: string, data: any) {
    const whereClause: Prisma.EmployeeWhereInput = (companyId === 'PLATFORM_SUPER_ADMIN' || !companyId)
      ? { id: employeeId }
      : { id: employeeId, companyId };
    const employee = await prisma.employee.findFirst({ where: whereClause });
    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    return prisma.employeeDocument.create({
      data: {
        ...data,
        employeeId
      }
    });
  }

  public static async getExpiringDocuments(companyId: string, days: number = 30, type?: string) {
    const targetDate = addDays(new Date(), days);
    const now = new Date();

    const isCompanyType = type === 'COMPANY';
    const isEmployeeType = !type || type === 'QID' || type === 'PASSPORT';

    const [employeeDocs, companyDocs] = await Promise.all([
      isEmployeeType
        ? prisma.employeeDocument.findMany({
            where: {
              employee: { companyId },
              expiryDate: { lte: targetDate, gte: now },
              // Filter by docType if a specific employee-doc type is requested
              ...(type && type !== 'COMPANY' ? { docType: type as any } : {}),
            },
            include: {
              employee: { select: { firstName: true, lastName: true, empCode: true } }
            },
            orderBy: { expiryDate: 'asc' }
          })
        : Promise.resolve([]),

      isCompanyType || !type
        ? prisma.companyDocument.findMany({
            where: {
              companyId,
              expiryDate: { lte: targetDate, gte: now }
            },
            orderBy: { expiryDate: 'asc' }
          })
        : Promise.resolve([]),
    ]);

    // Normalize to a single flat array with a consistent shape
    const normalizedEmployee = employeeDocs.map((doc: any) => ({
      id: doc.id,
      employeeId: doc.employeeId,
      employeeName: `${doc.employee.firstName} ${doc.employee.lastName}`,
      empCode: doc.employee.empCode,
      docType: doc.docType,
      documentUrl: doc.documentUrl,
      expiryDate: doc.expiryDate,
      daysRemaining: Math.ceil((new Date(doc.expiryDate).getTime() - now.getTime()) / (1000 * 3600 * 24)),
    }));

    const normalizedCompany = companyDocs.map((doc: any) => ({
      id: doc.id,
      employeeId: null,
      employeeName: 'Company',
      empCode: null,
      docType: doc.docType || 'COMPANY',
      documentUrl: doc.documentUrl,
      expiryDate: doc.expiryDate,
      daysRemaining: Math.ceil((new Date(doc.expiryDate).getTime() - now.getTime()) / (1000 * 3600 * 24)),
    }));

    return [...normalizedEmployee, ...normalizedCompany];
  }
}
