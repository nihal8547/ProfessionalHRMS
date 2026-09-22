import { Router } from 'express';
import { PerformanceController } from '../controllers/performance.controller';
import { requireAuth, requireRoles } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { 
  createDisciplinaryActionSchema, 
  updateDisciplinaryActionSchema, 
  deleteDisciplinaryActionSchema,
  createPerformanceAppraisalSchema,
  updatePerformanceAppraisalSchema,
  deletePerformanceAppraisalSchema
} from '../schemas/performance.schema';

const router = Router();

// Only HR and Super Admin can manage disciplinary actions and appraisals
router.use(requireAuth);
router.use(requireRoles(['HR_MANAGER', 'SUPER_ADMIN']));

// Disciplinary Routes
router.post('/disciplinary', validate(createDisciplinaryActionSchema), PerformanceController.createDisciplinaryAction);
router.get('/disciplinary', PerformanceController.getDisciplinaryActions);
router.patch('/disciplinary/:id/status', validate(updateDisciplinaryActionSchema), PerformanceController.updateDisciplinaryStatus);
router.put('/disciplinary/:id', validate(updateDisciplinaryActionSchema), PerformanceController.updateDisciplinaryAction);
router.delete('/disciplinary/:id', validate(deleteDisciplinaryActionSchema), PerformanceController.deleteDisciplinaryAction);

// Appraisal Routes
router.post('/appraisals', validate(createPerformanceAppraisalSchema), PerformanceController.createAppraisal);
router.get('/appraisals', PerformanceController.getAppraisals);
router.put('/appraisals/:id', validate(updatePerformanceAppraisalSchema), PerformanceController.updateAppraisal);
router.delete('/appraisals/:id', validate(deletePerformanceAppraisalSchema), PerformanceController.deleteAppraisal);

export default router;
