const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.payrollItem.deleteMany({}).then(() => console.log('Deleted PayrollItems')).catch(console.error).finally(() => prisma.$disconnect());
