import { prisma } from '../lib/prisma';
import { PrismaClient, CandidateStatus, EmployeeStatus } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class OnboardingService {
  public static async createCandidate(companyId: string, data: any) {
    const candidate = await prisma.candidate.create({
      data: {
        companyId,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        passportNumber: data.passportNumber,
        nationality: data.nationality,
        appliedPosition: data.appliedPosition,
        expectedSalary: data.expectedSalary,
      }
    });
    return candidate;
  }

  public static async getCandidates(companyId: string) {
    return prisma.candidate.findMany({
      where: { companyId },
      include: {
        onboarding: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  public static async getCandidateDetails(companyId: string, candidateId: string) {
    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, companyId },
      include: { onboarding: true }
    });
    if (!candidate) throw new AppError('Candidate not found', 404);
    return candidate;
  }

  public static async updateCandidate(companyId: string, candidateId: string, data: any) {
    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, companyId }
    });
    if (!candidate) throw new AppError('Candidate not found', 404);

    return prisma.candidate.update({
      where: { id: candidateId },
      data
    });
  }

  public static async deleteCandidate(companyId: string, candidateId: string) {
    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, companyId }
    });
    if (!candidate) throw new AppError('Candidate not found', 404);

    return prisma.candidate.delete({
      where: { id: candidateId }
    });
  }

  public static async updateStatus(companyId: string, id: string, status: CandidateStatus) {
    const candidate = await prisma.candidate.findFirst({ where: { id, companyId } });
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
