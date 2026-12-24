import { Router } from 'express';
import { EmployeeController } from '../controllers/employee.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createEmployeeSchema, updateEmployeeSchema, addDocumentSchema, getEmployeesQuerySchema } from '../schemas/employee.schema';

const router = Router();

// Public route for employee self-registration
router.post(
  '/public-register/:companyId',
  validate(createEmployeeSchema),
  EmployeeController.publicRegisterEmployee
);

// Apply auth to all routes in this file
router.use(requireAuth);

router.get(
  '/expiries/upcoming',
  requirePermission('compliance', 'read'),
  EmployeeController.getExpiringDocuments
);

router.get(
  '/',
  requirePermission('employees', 'read'),
  validate(getEmployeesQuerySchema),
  EmployeeController.getEmployees
);

router.post(
  '/',
  requirePermission('employees', 'write'),
  validate(createEmployeeSchema),
  EmployeeController.createEmployee
);

router.get(
  '/:id',
  requirePermission('employees', 'read'),
  EmployeeController.getEmployeeById
);

router.put(
  '/:id',
  requirePermission('employees', 'write'),
  validate(updateEmployeeSchema),
  EmployeeController.updateEmployee
);

router.post(
  '/:id/documents',
  requirePermission('documents', 'write'),
  validate(addDocumentSchema),
  EmployeeController.addDocument
);

router.delete(
  '/:id',
  requirePermission('employees', 'write'),
  EmployeeController.deleteEmployee
);

export default router;
