import { Router } from 'express';
import { DevController } from '../controllers/dev.controller';
import { requireAuth, requireSuperAdmin } from '../middlewares/auth.middleware';

const router = Router();

// Developer & Diagnostics routes are restricted exclusively to SuperAdmin (admin@webbea.qa)
router.use(requireAuth);
router.use(requireSuperAdmin);

router.get('/status', DevController.getStatus);
router.get('/companies', DevController.getCompanies);
router.get('/logs', DevController.getLogs);

export default router;

