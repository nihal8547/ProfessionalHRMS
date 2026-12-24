import { PrismaClient, EmployeeStatus, DocType } from '@prisma/client';
import { addDays } from 'date-fns';


const prisma = new PrismaClient();

async function main() {
  console.log('Seeding the database...');

  // 1. Create a Demo Company
  const company = await prisma.company.upsert({
    where: { crNumber: '12345678' },
    update: {},
    create: {
      nameEn: 'Qatar Tech Solutions W.L.L',
      nameAr: 'حلول التكنولوجيا القطرية ذ.م.م',
      crNumber: '12345678',
      crExpiry: addDays(new Date(), 365), // Next year
      establishmentCard: '100200300',
      establishmentExpiry: addDays(new Date(), 30), // Expires in 30 days
      molId: '456789',
      bankIban: 'QA85QNBA000000000000123456789', // Valid format QNB IBAN
      bankName: 'Qatar National Bank (QNB)',
      documents: {
        create: [
          {
            type: 'CR',
            documentUrl: 'https://example.com/cr.pdf',
            expiryDate: addDays(new Date(), 365),
          },
          {
            type: 'MUNICIPALITY_LICENSE',
            documentUrl: 'https://example.com/municipality.pdf',
            expiryDate: addDays(new Date(), 15), // Expires in 15 days
          }
        ]
      }
    }
  });

  console.log(`Created Company: ${company.nameEn}`);

  // 2. Create Default Roles
  const superAdminRole = await prisma.role.upsert({
    where: { companyId_name: { companyId: company.id, name: 'Super Admin' } },
    update: {},
    create: {
      companyId: company.id,
      name: 'Super Admin',
      description: 'Full system access',
      isSystem: true,
      permissions: {
        create: [
          { module: 'employees', action: 'read' },
          { module: 'employees', action: 'write' },
          { module: 'payroll', action: 'read' },
          { module: 'payroll', action: 'write' },
          { module: 'settings', action: 'write' }
        ]
      }
    }
  });

  const hrManagerRole = await prisma.role.upsert({
    where: { companyId_name: { companyId: company.id, name: 'HR Manager' } },
    update: {},
    create: {
      companyId: company.id,
      name: 'HR Manager',
      description: 'HR Department access',
      isSystem: true,
      permissions: {
        create: [
          { module: 'employees', action: 'read' },
          { module: 'employees', action: 'write' },
          { module: 'payroll', action: 'read' },
          { module: 'payroll', action: 'write' }
        ]
      }
    }
  });

  const employeeRole = await prisma.role.upsert({
    where: { companyId_name: { companyId: company.id, name: 'Employee' } },
    update: {},
    create: {
      companyId: company.id,
      name: 'Employee',
      description: 'Default role for employees with basic self-service access',
      isSystem: true,
      permissions: {
        create: [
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
        ]
      }
    }
  });

  // 3. Create Users
  const superAdmin = await prisma.user.upsert({
    where: { email: 'test@admin.com' },
    update: {
      roleId: superAdminRole.id,
    },
    create: {
      companyId: company.id,
      email: 'test@admin.com',
      password: 'test@123', 
      roleId: superAdminRole.id,
    }
  });

  const hrManager = await prisma.user.upsert({
    where: { email: 'hr@qatartech.com' },
    update: {
      roleId: hrManagerRole.id,
    },
    create: {
      companyId: company.id,
      email: 'hr@qatartech.com',
      password: 'hashed_password_placeholder',
      roleId: hrManagerRole.id,
    }
  });

  console.log('Seeding finished. Database is ready for Production usage.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
