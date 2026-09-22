import { Router } from 'express';
import { EmailSettingsController } from '../controllers/email-settings.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', EmailSettingsController.getSettings);
router.put('/', EmailSettingsController.updateSettings);
router.post('/test', EmailSettingsController.testEmail);

export default router;
