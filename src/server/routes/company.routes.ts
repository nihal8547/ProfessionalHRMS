import { Router } from 'express';
import { CompanyController } from '../controllers/company.controller';
import { requireAuth, requireRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get(
  '/settings',
  CompanyController.getSettings
);

router.put(
  '/settings',
  CompanyController.updateSettings
);

router.get(
  '/documents',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER']),
  CompanyController.getDocuments
);

router.post(
  '/documents',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER']),
  CompanyController.uploadDocument
);

router.delete(
  '/documents/:id',
  requireRoles(['SUPER_ADMIN', 'HR_MANAGER']),
  CompanyController.deleteDocument
);

export default router;
