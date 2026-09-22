import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({ where: { email: 'test@admin.com' } });
  if (!user) {
    console.log('User test@admin.com not found');
    return;
  }
  
  let role = await prisma.role.findFirst({
    where: { companyId: user.companyId, name: 'Super Admin', isSystem: true }
  });
  
  if (!role) {
    console.log('Super Admin role not found, creating it...');
    role = await prisma.role.create({
      data: {
        companyId: user.companyId,
        name: 'Super Admin',
        isSystem: true,
        description: 'Super Administrator'
      }
    });
  }
  
  await prisma.user.update({
    where: { id: user.id },
    data: { roleId: role.id }
  });
  
  console.log('Successfully set test@admin.com as Super Admin');
}

main().catch(console.error).finally(() => prisma.$disconnect());
