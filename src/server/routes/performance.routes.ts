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

router.use(requireAuth);

// Staff read their own reviews and write their self review. The service limits them to their own.
router.get('/appraisals', PerformanceController.getAppraisals);
router.put('/appraisals/:id/self-evaluation', PerformanceController.submitSelfEvaluation);

// Everything below is for HR and managers
router.use(requireRoles(['HR_MANAGER', 'SUPER_ADMIN']));

// Disciplinary Routes
router.post('/disciplinary', validate(createDisciplinaryActionSchema), PerformanceController.createDisciplinaryAction);
router.get('/disciplinary', PerformanceController.getDisciplinaryActions);
router.patch('/disciplinary/:id/status', validate(updateDisciplinaryActionSchema), PerformanceController.updateDisciplinaryStatus);
router.put('/disciplinary/:id', validate(updateDisciplinaryActionSchema), PerformanceController.updateDisciplinaryAction);
router.delete('/disciplinary/:id', validate(deleteDisciplinaryActionSchema), PerformanceController.deleteDisciplinaryAction);

// Template Routes
router.post('/templates', PerformanceController.createTemplate);
router.get('/templates', PerformanceController.getTemplates);

// Appraisal Routes
router.post('/appraisals', PerformanceController.createAppraisal);
router.put('/appraisals/:id/manager-evaluation', PerformanceController.submitManagerEvaluation);
router.delete('/appraisals/:id', PerformanceController.deleteAppraisal);

export default router;
