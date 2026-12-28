import { prisma } from '../lib/prisma';
import { PlanTier, SubscriptionStatus, BillingCycle, EmployeeStatus, Prisma } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { addDays } from 'date-fns';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { RealtimeService } from './realtime.service';
import { RoleService } from './role.service';
import { logger } from '../utils/logger';

export class SaasService {
  /**
   * Seed the default SaaS subscription plans if not yet created
   */
  public static async seedDefaultPlans() {
    const plans = [
      {
        code: PlanTier.STARTER,
        nameEn: 'Starter Tier',
        nameAr: 'الباقة الأساسية',
        priceMonthly: 199,
        priceAnnual: 1990,
        pricePerEmp: 0,
        maxEmployees: 20,
        maxStorageMb: 1024,
        allowedModules: ['CORE', 'ATTENDANCE', 'LEAVES', 'DOCUMENTS']
      },
      {
        code: PlanTier.GROWTH,
        nameEn: 'Growth (WPS & Payroll)',
        nameAr: 'باقة النمو والرواتب',
        priceMonthly: 499,
        priceAnnual: 4990,
        pricePerEmp: 18,
        maxEmployees: 100,
        maxStorageMb: 5120,
        allowedModules: [
          'CORE', 'ATTENDANCE', 'LEAVES', 'DOCUMENTS', 
          'PAYROLL', 'WPS', 'LOANS', 'EXPENSES', 'LETTERS', 'SETTLEMENTS'
        ]
      },
      {
        code: PlanTier.ENTERPRISE,
        nameEn: 'Enterprise Suite',
        nameAr: 'باقة الشركات الكبرى',
        priceMonthly: 999,
        priceAnnual: 9990,
        pricePerEmp: 25,
        maxEmployees: 5000,
        maxStorageMb: 20480,
        allowedModules: [
          'CORE', 'ATTENDANCE', 'LEAVES', 'DOCUMENTS', 
          'PAYROLL', 'WPS', 'LOANS', 'EXPENSES', 'LETTERS', 'SETTLEMENTS',
          'DEVICES', 'RECRUITMENT', 'PERFORMANCE', 'AI', 'REPORTS'
        ]
      }
    ];

    for (const planData of plans) {
      await prisma.plan.upsert({
        where: { code: planData.code },
        update: {
          nameEn: planData.nameEn,
          nameAr: planData.nameAr,
          priceMonthly: planData.priceMonthly,
          priceAnnual: planData.priceAnnual,
          pricePerEmp: planData.pricePerEmp,
          maxEmployees: planData.maxEmployees,
          maxStorageMb: planData.maxStorageMb,
          allowedModules: planData.allowedModules
        },
        create: planData
      });
    }
  }

  /**
   * List available public subscription plans
   */
  public static async getPlans() {
    await this.seedDefaultPlans();
    return prisma.plan.findMany({
      orderBy: { priceMonthly: 'asc' }
    });
  }

  /**
   * Get active subscription & quota consumption for a tenant company
   */
  public static async getSubscription(companyId: string) {
    if (!companyId || companyId === 'PLATFORM_SUPER_ADMIN') {
      await this.seedDefaultPlans();
      const enterprisePlan = await prisma.plan.findUnique({ where: { code: PlanTier.ENTERPRISE } });
      return {
        id: 'super-admin-virtual-sub',
        companyId: 'PLATFORM_SUPER_ADMIN',
        status: SubscriptionStatus.ACTIVE,
        cycle: BillingCycle.ANNUAL,
        currentPeriodStart: new Date(),
        currentPeriodEnd: addDays(new Date(), 3650),
        trialEndsAt: null,
        plan: enterprisePlan || {
          code: PlanTier.ENTERPRISE,
          nameEn: 'Enterprise Suite (Platform Super Admin)',
          maxEmployees: 99999,
          allowedModules: ['CORE', 'ATTENDANCE', 'LEAVES', 'DOCUMENTS', 'PAYROLL', 'WPS', 'LOANS', 'EXPENSES', 'LETTERS', 'SETTLEMENTS', 'DEVICES', 'RECRUITMENT', 'PERFORMANCE', 'AI', 'REPORTS']
        },
        activeEmployeesCount: 0,
        employeeQuota: 99999,
        daysRemaining: 3650,
        isTrial: false,
        isSuspended: false,
        isExpired: false
      };
    }

    let sub = await prisma.subscription.findUnique({
      where: { companyId },
      include: { plan: true, invoices: { orderBy: { createdAt: 'desc' }, take: 5 } }
    });

    // Auto-provision 14-day trial if company was created without subscription
    if (!sub) {
      const companyExists = await prisma.company.findUnique({ where: { id: companyId } });
      if (!companyExists) {
        throw new AppError('Tenant company not found', 404);
      }

      await this.seedDefaultPlans();
      const growthPlan = await prisma.plan.findUnique({ where: { code: PlanTier.GROWTH } });
      if (!growthPlan) throw new AppError('Plan configuration error', 500);

      sub = await prisma.subscription.create({
        data: {
          companyId,
          planId: growthPlan.id,
          status: SubscriptionStatus.TRIALING,
          cycle: BillingCycle.MONTHLY,
          currentPeriodStart: new Date(),
          currentPeriodEnd: addDays(new Date(), 14),
          trialEndsAt: addDays(new Date(), 14)
        },
        include: { plan: true, invoices: true }
      });
    }

    // Calculate usage metrics
    const activeEmployeesCount = await prisma.employee.count({
      where: { companyId, status: EmployeeStatus.ACTIVE }
    });

    const isTrial = sub.status === SubscriptionStatus.TRIALING;
    const isSuspended = sub.status === SubscriptionStatus.SUSPENDED;
    const now = new Date();
    const periodEnd = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : addDays(now, 30);
    const daysRemaining = Math.max(0, Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    const isExpired = periodEnd < now && sub.status !== SubscriptionStatus.ACTIVE && sub.status !== SubscriptionStatus.SUSPENDED;

    return {
      ...sub,
      activeEmployeesCount,
      employeeQuota: sub.plan?.maxEmployees ?? 100,
      daysRemaining,
      isTrial,
      isSuspended,
      isExpired
    };
  }

  /**
   * Self-Service Onboarding: Register a new Tenant Company + Admin User + 14-Day Free Trial
   */
  public static async registerTenant(data: {
    companyNameEn: string;
    companyNameAr?: string;
    crNumber?: string;
    molId?: string;
    adminName: string;
    adminEmail: string;
    adminPassword: string;
  }) {
    // 1. Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: data.adminEmail.toLowerCase() }
    });
    if (existingUser) {
      throw new AppError('An account with this email address already exists.', 400);
    }

    // 2. Check if CR number is already registered
    if (data.crNumber) {
      const existingCompany = await prisma.company.findFirst({
        where: { crNumber: data.crNumber }
      });
      if (existingCompany) {
        throw new AppError('A company with this Commercial Registration (CR) number is already registered.', 400);
      }
    }

    await this.seedDefaultPlans();
    
    // Choose selected plan or default to GROWTH
    const targetPlanTier = (data as any).selectedPlanCode 
      ? ((data as any).selectedPlanCode as PlanTier)
      : PlanTier.GROWTH;

    let chosenPlan = await prisma.plan.findUnique({ where: { code: targetPlanTier } });
    if (!chosenPlan) {
      chosenPlan = await prisma.plan.findUnique({ where: { code: PlanTier.GROWTH } });
    }
    if (!chosenPlan) throw new AppError('Default subscription plan not found', 500);

    const hashedPassword = await bcrypt.hash(data.adminPassword, 10);

    // 3. Create Company, Default Admin Role, Admin User, and Trial Subscription in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create Company
      const company = await tx.company.create({
        data: {
          nameEn: data.companyNameEn,
          nameAr: data.companyNameAr || '',
          crNumber: data.crNumber || `CR-${Date.now().toString().slice(-6)}`,
          molId: data.molId || null
        }
      });

      // Create Default Roles (Super Admin with full permissions and Employee with basic self-service)
      await RoleService.ensureDefaultRoles(company.id, tx);
      const adminRole = await tx.role.findFirstOrThrow({
        where: { companyId: company.id, name: 'Super Admin' }
      });

      // Create Admin User
      const adminUser = await tx.user.create({
        data: {
          companyId: company.id,
          email: data.adminEmail.toLowerCase(),
          password: hashedPassword,
          roleId: adminRole.id
        }
      });

      // Create 14-Day Trial Subscription
      const subscription = await tx.subscription.create({
        data: {
          companyId: company.id,
          planId: chosenPlan!.id,
          status: SubscriptionStatus.TRIALING,
          cycle: BillingCycle.MONTHLY,
          currentPeriodStart: new Date(),
          currentPeriodEnd: addDays(new Date(), 14),
          trialEndsAt: addDays(new Date(), 14)
        }
      });

      return { company, adminUser, subscription };
    });

    // Generate JWT access token for instant session sign-in
    const accessToken = jwt.sign(
      {
        id: result.adminUser.id,
        roleId: result.adminUser.roleId,
        role: 'Super Admin',
        companyId: result.company.id,
        isSuperAdmin: false
      },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '8h' }
    );

    // Emit real-time notification to Super Admin
    RealtimeService.emitToSuperAdmin('tenants:updated', {
      type: 'NEW_REGISTRATION',
      companyId: result.company.id,
      companyName: result.company.nameEn,
      adminEmail: result.adminUser.email
    });

    return {
      accessToken,
      user: {
        id: result.adminUser.id,
        email: result.adminUser.email,
        name: data.adminName,
        role: 'Super Admin',
        companyId: result.company.id,
        permissions: { '*': ['*'] }
      },
      company: result.company,
      subscription: {
        planCode: chosenPlan!.code,
        planName: chosenPlan!.nameEn,
        trialEndsAt: result.subscription.trialEndsAt
      }
    };
  }

  /**
   * Super Admin Platform Control Plane Metrics
   */
  public static async getPlatformMetrics() {
    const totalCompanies = await prisma.company.count();
    const totalEmployees = await prisma.employee.count();
    const totalUsers = await prisma.user.count();

    const activeSubs = await prisma.subscription.findMany({
      where: { status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] } },
      include: { plan: true }
    });

    // Calculate approximate Monthly Recurring Revenue (MRR)
    const mrr = activeSubs.reduce((acc, sub) => {
      if (sub.status !== SubscriptionStatus.ACTIVE) return acc;
      return acc + Number(sub.plan.priceMonthly);
    }, 0);

    const companies = await prisma.company.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: {
        subscription: { include: { plan: true } },
        _count: { select: { employees: true, users: true } }
      }
    });

    return {
      totalCompanies,
      totalEmployees,
      totalUsers,
      activeSubscriptions: activeSubs.filter(s => s.status === SubscriptionStatus.ACTIVE).length,
      trialingSubscriptions: activeSubs.filter(s => s.status === SubscriptionStatus.TRIALING).length,
      monthlyRecurringRevenue: mrr,
      recentTenants: companies
    };
  }

  /**
   * True for the first Super Admin password. It was published in this repository,
   * so it must never open an account again. Only its SHA-256 is kept here.
   */
  public static isPublicAdminPassword(password: string) {
    return createHash('sha256').update(password).digest('hex') === '08e78600bf99302229ef1ca507e35ece728f7433b56619dff9ed84f97246226f';
  }

  /**
   * Create the platform Super Admin, or give it a new password, from SUPER_ADMIN_PASSWORD.
   * Without that setting nothing is created or changed.
   */
  public static async seedSuperAdmin() {
    const email = 'admin@webbea.qa';
    const password = env.SUPER_ADMIN_PASSWORD;
    if (!password) {
      logger.warn('SUPER_ADMIN_PASSWORD is not set, so the Super Admin account was not created or changed.');
      return;
    }
    if (this.isPublicAdminPassword(password)) {
      logger.error('SUPER_ADMIN_PASSWORD is the old public password. Choose another one.');
      return;
    }

    const existing = await prisma.superAdmin.findUnique({ where: { email } });
    if (existing && await bcrypt.compare(password, existing.password)) return;

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.superAdmin.upsert({
      where: { email },
      update: { password: hashedPassword },
      create: { email, password: hashedPassword, name: 'Webbea Platform Admin', role: 'SUPER_ADMIN', isActive: true }
    });
    logger.info('Super Admin password set from SUPER_ADMIN_PASSWORD.');
  }

  /**
   * Super Admin Login
   */
  public static async adminLogin(data: { email: string; password: string }) {
    if (!data?.email || !data?.password) {
      throw new AppError('Email and Password are required', 400);
    }
    const email = data.email.toLowerCase().trim();
    const admin = await prisma.superAdmin.findUnique({ where: { email } });

    if (!admin || !admin.isActive) {
      throw new AppError('Invalid admin email or password', 401);
    }

    const isValid = !this.isPublicAdminPassword(data.password) && await bcrypt.compare(data.password, admin.password);
    if (!isValid) {
      throw new AppError('Invalid admin email or password', 401);
    }

    const tokenPayload = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: 'SUPER_ADMIN',
      companyId: 'PLATFORM_SUPER_ADMIN',
      isSuperAdmin: true
    };

    const accessToken = jwt.sign(tokenPayload, env.JWT_ACCESS_SECRET, { expiresIn: '8h' });

    return {
      accessToken,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        isSuperAdmin: true
      }
    };
  }

  /**
   * Fetch all tenant companies with detailed metrics & subscription info
   */
  public static async getPlatformTenants(query?: { search?: string; status?: string; page?: string; limit?: string }) {
    const page = parseInt(query?.page || '1');
    const limit = parseInt(query?.limit || '20');
    const skip = (page - 1) * limit;

    const where: Prisma.CompanyWhereInput = {};

    if (query?.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { nameEn: { contains: term, mode: 'insensitive' } },
        { nameAr: { contains: term, mode: 'insensitive' } },
        { crNumber: { contains: term, mode: 'insensitive' } },
        { molId: { contains: term, mode: 'insensitive' } }
      ];
    }

    if (query?.status && query.status !== 'ALL') {
      where.subscription = { status: query.status as SubscriptionStatus };
    }

    const [tenants, total] = await Promise.all([
      prisma.company.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          subscription: { include: { plan: true } },
          _count: { select: { employees: true, users: true } },
          users: {
            take: 1,
            select: { id: true, email: true, createdAt: true }
          }
        }
      }),
      prisma.company.count({ where })
    ]);

    const formatted = tenants.map((t) => {
      const sub = t.subscription;
      const now = new Date();
      const daysRemaining = sub?.currentPeriodEnd
        ? Math.max(0, Math.ceil((sub.currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
        : 0;

      return {
        id: t.id,
        nameEn: t.nameEn,
        nameAr: t.nameAr,
        crNumber: t.crNumber,
        molId: t.molId,
        createdAt: t.createdAt,
        employeeCount: t._count.employees,
        userCount: t._count.users,
        primaryAdminEmail: t.users[0]?.email || 'N/A',
        subscription: sub ? {
          id: sub.id,
          planCode: sub.plan.code,
          planName: sub.plan.nameEn,
          status: sub.status,
          cycle: sub.cycle,
          currentPeriodEnd: sub.currentPeriodEnd,
          daysRemaining,
          maxEmployees: sub.plan.maxEmployees,
          priceMonthly: sub.plan.priceMonthly
        } : null
      };
    });

    return {
      tenants: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Update a Tenant's Subscription (Tier, Status, Extend Trial)
   */
  public static async updateTenantSubscription(companyId: string, data: {
    planCode?: PlanTier;
    status?: SubscriptionStatus;
    extendDays?: number;
    billingCycle?: BillingCycle;
  }) {
    let sub = await prisma.subscription.findUnique({
      where: { companyId },
      include: { plan: true }
    });

    if (!sub) {
      await this.getSubscription(companyId);
      sub = await prisma.subscription.findUnique({
        where: { companyId },
        include: { plan: true }
      });
    }

    if (!sub) throw new AppError('Subscription record not found', 404);

    let planId = sub.planId;
    if (data.planCode) {
      const targetPlan = await prisma.plan.findUnique({ where: { code: data.planCode } });
      if (!targetPlan) throw new AppError('Invalid plan code', 400);
      planId = targetPlan.id;
    }

    let newPeriodEnd = sub.currentPeriodEnd;
    if (data.extendDays && data.extendDays > 0) {
      const baseDate = sub.currentPeriodEnd > new Date() ? sub.currentPeriodEnd : new Date();
      newPeriodEnd = addDays(baseDate, data.extendDays);
    }

    const updated = await prisma.subscription.update({
      where: { companyId },
      data: {
        planId,
        status: data.status || sub.status,
        cycle: data.billingCycle || sub.cycle,
        currentPeriodEnd: newPeriodEnd,
        trialEndsAt: data.status === SubscriptionStatus.TRIALING ? newPeriodEnd : sub.trialEndsAt
      },
      include: { plan: true }
    });

    // Real-time synchronization to tenant workspace (<50ms)
    RealtimeService.emitToCompany(companyId, 'subscription:updated', {
      status: updated.status,
      planCode: updated.plan.code,
      planName: updated.plan.nameEn,
      employeeQuota: updated.plan.maxEmployees,
      allowedModules: updated.plan.allowedModules,
      currentPeriodEnd: updated.currentPeriodEnd
    });

    if (updated.status === SubscriptionStatus.SUSPENDED) {
      RealtimeService.emitToCompany(companyId, 'workspace:suspended', {
        message: 'Your organization workspace has been suspended by Platform Administration'
      });
    }

    // Real-time synchronization to Super Admins
    RealtimeService.emitToSuperAdmin('tenants:updated', {
      type: 'SUBSCRIPTION_CHANGED',
      companyId,
      status: updated.status,
      planCode: updated.plan.code
    });

    return updated;
  }
}
