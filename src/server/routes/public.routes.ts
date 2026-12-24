import { prisma } from '../lib/prisma';
import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

import { VacancyController } from '../controllers/vacancy.controller';

const router = Router();

// GET /api/v1/public/vacancies/:companyId
router.get('/vacancies/:companyId', VacancyController.getPublicVacancies);

// POST /api/v1/public/apply/:companyId
router.post('/apply/:companyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { companyId } = req.params;
    const { firstName, lastName, email, phone, appliedPosition, cvUrl } = req.body;

    // Optional validation (in real prod, use zod here)
    if (!firstName || !lastName || !email || !appliedPosition) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    const candidate = await prisma.candidate.create({
      data: {
        companyId,
        firstName,
        lastName,
        email,
        phone,
        appliedPosition,
        cvUrl,
        status: 'APPLIED',
      }
    });

    res.status(201).json({ success: true, data: candidate });
  } catch (error: any) {
    // If email already exists, Prisma will throw unique constraint error
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    next(error);
  }
});

export default router;
