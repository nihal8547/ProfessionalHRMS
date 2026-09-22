import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const superAdmin = await prisma.role.findFirst({ where: { name: 'Super Admin' } });
  if (!superAdmin) return console.log('Super Admin role not found');
  
  const modules = ['employees', 'payroll', 'settings', 'attendance', 'documents', 'compliance', 'leaves', 'loans', 'expenses', 'approvals', 'settlements'];
  const actions = ['read', 'write'];
  
  for (const module of modules) {
    for (const action of actions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_module_action: {
            roleId: superAdmin.id,
            module,
            action
          }
        },
        update: {},
        create: {
          roleId: superAdmin.id,
          module,
          action
        }
      });
    }
  }
  console.log('All permissions added to Super Admin');
}
run().catch(console.error).finally(() => prisma.$disconnect());
