import { prisma } from '../lib/prisma';
import { PrismaClient, EmployeeStatus, Prisma } from '@prisma/client';
import { addDays } from 'date-fns';
import { AppError } from '../middlewares/error.middleware';
import bcrypt from 'bcryptjs';



export class EmployeeService {
  public static async getEmployees(companyId: string, query: { page?: string, limit?: string, search?: string, status?: EmployeeStatus }) {
    const page = parseInt(query.page || '1');
    const limit = parseInt(query.limit || '10');
    const skip = (page - 1) * limit;

    const where: Prisma.EmployeeWhereInput = { companyId };
    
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
          status: true,
          joinDate: true,
          nationality: true,
          designation: true,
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
    const { 
      documents, createLogin, email, password, roleId, 
      qidExpiry, passportExpiry, role, ...employeeData 
    } = data;

    if (!employeeData.empCode) {
      employeeData.empCode = `EMP-${Math.floor(10000 + Math.random() * 90000)}`;
    }
    
    if (!employeeData.nationality) {
      employeeData.nationality = 'Unknown';
    }

    if (employeeData.joinDate) {
      employeeData.joinDate = new Date(employeeData.joinDate);
    }

    // Check if employee with qid or empCode already exists
    const exists = await prisma.employee.findFirst({
      where: {
        OR: [
          { qidNumber: employeeData.qidNumber },
          { empCode: employeeData.empCode }
        ]
      }
    });

    if (exists) {
      throw new AppError('Employee with this QID or Employee Code already exists', 400);
    }

    if (createLogin) {
      if (!email || !password) {
        throw new AppError('Email and Password are required to create a login account', 400);
      }
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new AppError('User with this email already exists', 400);
      }
    }

    return prisma.$transaction(async (tx) => {
      let userId = undefined;
      
      if (createLogin && email && password) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await tx.user.create({
          data: {
            companyId,
            email,
            password: hashedPassword,
            roleId: roleId || null
          }
        });
        userId = user.id;
      }

      const employee = await tx.employee.create({
        data: {
          ...employeeData,
          companyId,
          userId,
          documents: documents && documents.length > 0 ? {
            create: documents
          } : undefined
        },
        include: { documents: true, user: { select: { id: true, email: true, roleId: true } } }
      });
      return employee;
    });
  }

  public static async getEmployeeById(companyId: string, id: string) {
    const employee = await prisma.employee.findFirst({
      where: { id, companyId },
      include: {
        documents: true,
        leaveRequests: {
          orderBy: { startDate: 'desc' }
        },
        payrolls: {
          include: { batch: true },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    return employee;
  }

  public static async updateEmployee(companyId: string, id: string, data: any) {
    const employee = await prisma.employee.findFirst({ where: { id, companyId } });
    if (!employee) {
      throw new AppError('Employee not found', 404);
    }

    const { 
      documents, createLogin, email, password, roleId, 
      qidExpiry, passportExpiry, role, ...employeeData 
    } = data;

    if (employeeData.joinDate) {
      employeeData.joinDate = new Date(employeeData.joinDate);
    }

    return prisma.employee.update({
      where: { id },
      data: employeeData
    });
  }

  public static async addDocument(companyId: string, employeeId: string, data: any) {
    const employee = await prisma.employee.findFirst({ where: { id: employeeId, companyId } });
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
