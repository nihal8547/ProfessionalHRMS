import { prisma } from '../lib/prisma';
import { PrismaClient, CandidateStatus, EmployeeStatus } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class OnboardingService {
  private static normalizeExpectedSalary(val: any): number | null | undefined {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const num = Number(val);
    return Number.isNaN(num) ? null : num;
  }

  public static async createCandidate(companyId: string, data: any) {
    const status: CandidateStatus = data.status || 'APPLIED';
    const expectedSalary = this.normalizeExpectedSalary(data.expectedSalary);

    return prisma.$transaction(async (tx) => {
      const candidate = await tx.candidate.create({
        data: {
          companyId,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phone || null,
          passportNumber: data.passportNumber || null,
          nationality: data.nationality || null,
          appliedPosition: data.appliedPosition,
          expectedSalary: expectedSalary ?? null,
          status,
          cvUrl: data.cvUrl || null,
          cvFileName: data.cvFileName || null,
          experienceYears: data.experienceYears || null,
          education: data.education || null,
          skills: data.skills || null,
          currentLocation: data.currentLocation || null,
          noticePeriod: data.noticePeriod || null,
          cvSummary: data.cvSummary || null,
        }
      });

      if (status === 'HIRED') {
        await tx.onboardingChecklist.create({
          data: { candidateId: candidate.id }
        });
      }

      return candidate;
    });
  }

  public static async getCandidates(companyId: string) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    return prisma.candidate.findMany({
      where: isSuper ? {} : { companyId },
      include: {
        onboarding: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  public static async getCandidateDetails(companyId: string, candidateId: string) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const candidate = await prisma.candidate.findFirst({
      where: isSuper ? { id: candidateId } : { id: candidateId, companyId },
      include: { onboarding: true }
    });
    if (!candidate) throw new AppError('Candidate not found', 404);
    return candidate;
  }

  public static async updateCandidate(companyId: string, candidateId: string, data: any) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const candidate = await prisma.candidate.findFirst({
      where: isSuper ? { id: candidateId } : { id: candidateId, companyId }
    });
    if (!candidate) throw new AppError('Candidate not found', 404);

    const updatePayload: any = { ...data };
    if ('expectedSalary' in updatePayload) {
      updatePayload.expectedSalary = this.normalizeExpectedSalary(updatePayload.expectedSalary);
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.candidate.update({
        where: { id: candidateId },
        data: updatePayload
      });

      if (updatePayload.status === 'HIRED') {
        const existingChecklist = await tx.onboardingChecklist.findUnique({
          where: { candidateId }
        });
        if (!existingChecklist) {
          await tx.onboardingChecklist.create({
            data: { candidateId }
          });
        }
      }

      return updated;
    });
  }

  public static async deleteCandidate(companyId: string, candidateId: string) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const candidate = await prisma.candidate.findFirst({
      where: isSuper ? { id: candidateId } : { id: candidateId, companyId }
    });
    if (!candidate) throw new AppError('Candidate not found', 404);

    return prisma.candidate.delete({
      where: { id: candidateId }
    });
  }

  public static async updateStatus(companyId: string, id: string, status: CandidateStatus) {
    const isSuper = companyId === 'PLATFORM_SUPER_ADMIN' || !companyId;
    const candidate = await prisma.candidate.findFirst({
      where: isSuper ? { id } : { id, companyId }
    });
    if (!candidate) {
      throw new AppError('Candidate not found', 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedCandidate = await tx.candidate.update({
        where: { id },
        data: { status }
      });

      // If moved to HIRED, automatically initialize their Onboarding Checklist
      if (status === 'HIRED') {
        const existingChecklist = await tx.onboardingChecklist.findUnique({
          where: { candidateId: id }
        });
        if (!existingChecklist) {
          await tx.onboardingChecklist.create({
            data: { candidateId: id }
          });
        }
      }

      return updatedCandidate;
    });

    return updated;
  }

  public static async updateChecklist(companyId: string, candidateId: string, data: any) {
    const candidate = await prisma.candidate.findFirst({ 
      where: { id: candidateId, companyId },
      include: { onboarding: true }
    });

    if (!candidate || !candidate.onboarding) {
      throw new AppError('Checklist not found for this candidate', 404);
    }

    const updatedChecklist = await prisma.onboardingChecklist.update({
      where: { candidateId },
      data
    });

    // Business Logic: If QID is issued, automatically create an Employee record
    if (data.qidIssued && !candidate.onboarding.qidIssued) {
      // Create Employee
      const empCode = `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
      
      await prisma.employee.create({
        data: {
          companyId,
          empCode,
          firstName: candidate.firstName,
          lastName: candidate.lastName,
          // If we don't have a QID yet from the candidate form, use a placeholder
          qidNumber: 'PENDING', 
          passportNumber: candidate.passportNumber || `PASS-${Math.floor(1000+Math.random()*9000)}`,
          nationality: candidate.nationality || 'Unknown',
          joinDate: new Date(),
          basicSalary: candidate.expectedSalary || 0,
          department: candidate.appliedPosition,
          status: EmployeeStatus.ACTIVE
        } as any
      });
    }

    return updatedChecklist;
  }
}
