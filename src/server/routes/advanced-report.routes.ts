import { Router } from 'express';
import { AdvancedReportController } from '../controllers/advanced-report.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createReportTemplateSchema, updateReportTemplateSchema, scheduleReportSchema, generateReportSchema } from '../schemas/report.schema';

const router = Router();

// Protect all routes
router.use(requireAuth);

// Template CRUD
router.get('/templates', AdvancedReportController.getTemplates);
router.post('/templates', validate(createReportTemplateSchema), AdvancedReportController.createTemplate);
router.patch('/templates/:id', validate(updateReportTemplateSchema), AdvancedReportController.updateTemplate);
router.delete('/templates/:id', AdvancedReportController.deleteTemplate);

// Dynamic Generation & Export
router.post('/generate', validate(generateReportSchema), AdvancedReportController.generateData);
router.post('/export', validate(generateReportSchema), AdvancedReportController.exportData);

// Scheduling
router.post('/schedules', validate(scheduleReportSchema), AdvancedReportController.createSchedule);

export default router;
