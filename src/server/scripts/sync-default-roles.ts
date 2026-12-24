import { prisma } from '../lib/prisma';
import { RoleService } from '../services/role.service';

async function main() {
  console.log('Syncing default roles for all companies...');
  const companies = await prisma.company.findMany({
    select: { id: true, nameEn: true }
  });

  console.log(`Found ${companies.length} companies.`);

  for (const comp of companies) {
    console.log(`Ensuring default roles for: ${comp.nameEn} (${comp.id})`);
    const empRole = await RoleService.ensureDefaultRoles(comp.id);
    console.log(`-> Employee role ID: ${empRole?.id}`);
  }

  // Also assign Employee role to any existing users who have no role assigned
  const usersWithoutRole = await prisma.user.findMany({
    where: {
      roleId: null,
      companyId: { not: 'PLATFORM_SUPER_ADMIN' }
    }
  });

  console.log(`Found ${usersWithoutRole.length} users without a role.`);
  for (const user of usersWithoutRole) {
    const empRole = await prisma.role.findFirst({
      where: { companyId: user.companyId, name: 'Employee' }
    });
    if (empRole) {
      await prisma.user.update({
        where: { id: user.id },
        data: { roleId: empRole.id }
      });
      console.log(`-> Assigned Employee role to user: ${user.email}`);
    }
  }

  console.log('Default roles sync completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

