import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

export class VacancyController {
  public static async createVacancy(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { title, department, location, employmentType, description, requirements, skills, isActive, closingDate } = req.body;
      
      const vacancy = await prisma.jobVacancy.create({
        data: {
          companyId,
          title,
          department,
          location,
          employmentType,
          description,
          requirements,
          skills,
          isActive: isActive !== undefined ? isActive : true,
          closingDate: closingDate ? new Date(closingDate) : null,
        }
      });
      
      res.status(201).json({ success: true, data: vacancy });
    } catch (error) {
      next(error);
    }
  }

  public static async getCompanyVacancies(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const vacancies = await prisma.jobVacancy.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' }
      });
      
      res.status(200).json({ success: true, data: vacancies });
    } catch (error) {
      next(error);
    }
  }
  
  public static async updateVacancy(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      
      const vacancy = await prisma.jobVacancy.findFirst({
        where: { id, companyId }
      });
      
      if (!vacancy) {
        return res.status(404).json({ success: false, message: 'Vacancy not found' });
      }
      
      const { title, department, location, employmentType, description, requirements, skills, isActive, closingDate } = req.body;
      
      const updated = await prisma.jobVacancy.update({
        where: { id },
        data: {
          title,
          department,
          location,
          employmentType,
          description,
          requirements,
          skills,
          isActive,
          closingDate: closingDate ? new Date(closingDate) : null,
        }
      });
      
      res.status(200).json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteVacancy(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      
      await prisma.jobVacancy.deleteMany({
        where: { id, companyId }
      });
      
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  public static async getPublicVacancies(req: Request, res: Response, next: NextFunction) {
    try {
      const { companyId } = req.params;
      const vacancies = await prisma.jobVacancy.findMany({
        where: { 
          companyId,
          isActive: true
        },
        orderBy: { createdAt: 'desc' }
      });
      
      res.status(200).json({ success: true, data: vacancies });
    } catch (error) {
      next(error);
    }
  }
}
