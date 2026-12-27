import { prisma } from '../lib/prisma';
import { PrismaClient, DisciplinaryType } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';
import { isPlainStaff, Login } from '../lib/access';
import { StaffNewsService } from './staff-news.service';



export class PerformanceService {
  // Disciplinary Actions
  public static async createDisciplinaryAction(companyId: string, data: any) {
    // Verify the employee belongs to this company
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, companyId }
    });
    if (!employee) {
      throw new AppError('Employee not found in your company', 404);
    }

    return prisma.disciplinaryAction.create({
      data: {
        employeeId: data.employeeId,
        type: data.type,
        date: new Date(data.date),
        reason: data.reason,
        deductionAmount: data.deductionAmount,
        status: 'ACTIVE'
      }
    });
  }

  public static async getDisciplinaryActions(companyId: string) {
    return prisma.disciplinaryAction.findMany({
      where: {
        employee: { companyId }
      },
      include: { employee: true },
      orderBy: { date: 'desc' }
    });
  }

  public static async updateDisciplinaryStatus(companyId: string, actionId: string, status: string) {
    const action = await prisma.disciplinaryAction.findFirst({
      where: { id: actionId, employee: { companyId } }
    });
    if (!action) throw new AppError('Disciplinary action not found', 404);

    return prisma.disciplinaryAction.update({
      where: { id: actionId },
      data: { status }
    });
  }

  public static async updateDisciplinaryAction(companyId: string, actionId: string, data: any) {
    const action = await prisma.disciplinaryAction.findFirst({
      where: { id: actionId, employee: { companyId } }
    });
    if (!action) throw new AppError('Disciplinary action not found', 404);

    return prisma.disciplinaryAction.update({
      where: { id: actionId },
      data: {
        type: data.type,
        date: data.date ? new Date(data.date) : undefined,
        reason: data.reason,
        deductionAmount: data.deductionAmount
      }
    });
  }

  public static async deleteDisciplinaryAction(companyId: string, actionId: string) {
    const action = await prisma.disciplinaryAction.findFirst({
      where: { id: actionId, employee: { companyId } }
    });
    if (!action) throw new AppError('Disciplinary action not found', 404);

    return prisma.disciplinaryAction.delete({
      where: { id: actionId }
    });
  }

  // Templates
  public static async createTemplate(companyId: string, data: any) {
    return prisma.performanceTemplate.create({
      data: {
        companyId,
        name: data.name,
        description: data.description,
        department: data.department,
        questions: data.questions
      }
    });
  }

  public static async getTemplates(companyId: string) {
    return prisma.performanceTemplate.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' }
    });
  }

  // Performance Appraisals
  public static async createAppraisal(companyId: string, reviewerId: string, data: any) {
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, companyId }
    });
    if (!employee) {
      throw new AppError('Employee not found in your company', 404);
    }

    const review = await prisma.performanceAppraisal.create({
      data: {
        employeeId: data.employeeId,
        reviewerId,
        templateId: data.templateId,
        reviewPeriod: data.reviewPeriod,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        status: 'SELF_EVALUATION_PENDING'
      }
    });
    await StaffNewsService.add({
      employeeId: review.employeeId, kind: 'REVIEW', title: 'Write your self review', body: review.reviewPeriod, refId: review.id
    });
    return review;
  }

  public static async submitSelfEvaluation(companyId: string, appraisalId: string, selfEvaluation: any, login: Login) {
    const own = await isPlainStaff(login) ? { userId: login.id } : {};
    const appraisal = await prisma.performanceAppraisal.findFirst({
      where: { id: appraisalId, employee: { companyId, ...own } }
    });
    if (!appraisal) throw new AppError('Appraisal not found', 404);
    if (!['SELF_EVALUATION_PENDING', 'OVERDUE'].includes(appraisal.status)) {
      throw new AppError('This self review is already sent.', 400);
    }

    return prisma.performanceAppraisal.update({
      where: { id: appraisalId },
      data: {
        selfEvaluation,
        selfEvaluatedAt: new Date(),
        status: 'MANAGER_EVALUATION_PENDING'
      }
    });
  }

  public static async submitManagerEvaluation(companyId: string, appraisalId: string, managerEvaluation: any, rating: number, comments: string) {
    const appraisal = await prisma.performanceAppraisal.findFirst({
      where: { id: appraisalId, employee: { companyId } }
    });
    if (!appraisal) throw new AppError('Appraisal not found', 404);

    const review = await prisma.performanceAppraisal.update({
      where: { id: appraisalId },
      data: {
        managerEvaluation,
        rating,
        comments,
        managerEvaluatedAt: new Date(),
        status: 'COMPLETED'
      }
    });
    await StaffNewsService.add({
      employeeId: review.employeeId, kind: 'REVIEW', title: 'Your review is ready', body: review.reviewPeriod, refId: review.id
    });
    return review;
  }

  public static async getAppraisals(companyId: string, login: Login) {
    const own = await isPlainStaff(login) ? { userId: login.id } : {};
    return prisma.performanceAppraisal.findMany({
      where: {
        employee: { companyId, ...own }
      },
      include: { employee: true, template: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  public static async deleteAppraisal(companyId: string, appraisalId: string) {
    const appraisal = await prisma.performanceAppraisal.findFirst({
      where: { id: appraisalId, employee: { companyId } }
    });
    if (!appraisal) throw new AppError('Appraisal not found', 404);

    return prisma.performanceAppraisal.delete({
      where: { id: appraisalId }
    });
  }
}
