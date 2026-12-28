import bcrypt from 'bcryptjs';
import { PlanTier, SubscriptionStatus } from '@prisma/client';
import { addDays } from 'date-fns';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { RoleService } from './role.service';

const EMAIL = 'apptest@webbea.qa';
const COMPANY_CR = 'APP-TEST';
const SCHEDULE_DAYS = 60;

/**
 * An ordinary staff login for trying the staff app. It lives in its own company, so it never touches real staff or payroll.
 * TEST_STAFF_PASSWORD turns it on. Without that setting the login is switched off.
 */
export const setUpTestLogin = async () => {
  const password = env.TEST_STAFF_PASSWORD;
  const found = await prisma.user.findUnique({ where: { email: EMAIL }, include: { company: { select: { crNumber: true } } } });
  if (found && found.company.crNumber !== COMPANY_CR) {
    logger.error(`${EMAIL} belongs to a real company, so the test login was left alone.`);
    return;
  }
  if (!password) {
    if (found?.isActive) {
      await prisma.user.update({ where: { id: found.id }, data: { isActive: false } });
      logger.info('TEST_STAFF_PASSWORD is not set, so the test login was switched off.');
    }
    return;
  }

  const company = await prisma.company.upsert({
    where: { crNumber: COMPANY_CR },
    update: {},
    create: { nameEn: 'App test company', nameAr: 'شركة تجربة التطبيق', crNumber: COMPANY_CR }
  });
  const plan = await prisma.plan.findUniqueOrThrow({ where: { code: PlanTier.ENTERPRISE } });
  const until = addDays(new Date(), 3650);
  // Kept as a trial, so that it is not counted as income.
  await prisma.subscription.upsert({
    where: { companyId: company.id },
    update: {},
    create: { companyId: company.id, planId: plan.id, status: SubscriptionStatus.TRIALING, currentPeriodEnd: until, trialEndsAt: until }
  });
  await RoleService.ensureDefaultRoles(company.id);
  const role = await prisma.role.findFirstOrThrow({ where: { companyId: company.id, name: 'Employee' } });

  const samePassword = found && await bcrypt.compare(password, found.password);
  const secret = samePassword ? {} : { password: await bcrypt.hash(password, 10), passwordChangedAt: new Date() };
  const user = found
    ? await prisma.user.update({ where: { id: found.id }, data: { ...secret, isActive: true } })
    : await prisma.user.create({ data: { companyId: company.id, email: EMAIL, name: 'App Tester', roleId: role.id, password: await bcrypt.hash(password, 10) } });

  const employee = await prisma.employee.upsert({
    where: { companyId_empCode: { companyId: company.id, empCode: 'TEST-001' } },
    update: { userId: user.id },
    create: {
      companyId: company.id, userId: user.id, empCode: 'TEST-001', firstName: 'App', lastName: 'Tester',
      qidNumber: '00000000000', passportNumber: 'TEST', nationality: 'India', department: 'Operations', designation: 'Tester',
      joinDate: new Date('2026-01-01'), basicSalary: 3000, housingAllowance: 800, transportAllowance: 400
    }
  });

  const shift = await prisma.shift.findFirst({ where: { companyId: company.id, name: 'Morning' } })
    ?? await prisma.shift.create({ data: { companyId: company.id, name: 'Morning', startTime: '07:00', endTime: '15:00' } });
  const today = new Date(new Date().toISOString().slice(0, 10));
  await prisma.shiftAssignment.createMany({
    data: Array.from({ length: SCHEDULE_DAYS }, (_, n) => {
      const date = addDays(today, n);
      const isOffDay = [5, 6].includes(date.getUTCDay());
      return { employeeId: employee.id, date, isOffDay, shiftId: isOffDay ? null : shift.id };
    }),
    skipDuplicates: true
  });
  logger.info(`Test login ${EMAIL} is ready.`);
};
