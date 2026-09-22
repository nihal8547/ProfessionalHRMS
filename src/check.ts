import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const user = await prisma.user.findUnique({
    where: { email: 'test@admin.com' },
    include: { role: { include: { permissions: true } } }
  });
  console.log('Role:', user?.role?.name);
  console.log('Permissions:', user?.role?.permissions);
}
run().catch(console.error).finally(() => prisma.$disconnect());
