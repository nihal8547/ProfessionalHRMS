const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const employees = await prisma.employee.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { user: true }
  });
  console.log('--- RECENT EMPLOYEES ---');
  employees.forEach(e => {
    console.log({
      id: e.id,
      name: `${e.firstName} ${e.lastName}`,
      empCode: e.empCode,
      userId: e.userId,
      userEmail: e.user?.email,
      isActive: e.user?.isActive,
      roleId: e.user?.roleId,
      hasPassword: !!e.user?.password
    });
  });

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
      roleId: true,
      role: { select: { name: true } },
      createdAt: true
    }
  });
  console.log('--- RECENT USERS ---');
  console.log(JSON.stringify(users, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());

