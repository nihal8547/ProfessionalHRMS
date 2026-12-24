import { Router } from 'express';
import { SaasController } from '../controllers/saas.controller';
import { requireAuth, requireSuperAdmin } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { registerTenantSchema, saasAdminLoginSchema, updateTenantSubscriptionSchema } from '../schemas/saas.schema';

const router = Router();

// Public SaaS routes
router.get('/plans', SaasController.getPlans);
router.post('/register', validate(registerTenantSchema), SaasController.registerTenant);
router.post('/admin/login', validate(saasAdminLoginSchema), SaasController.adminLogin);

// Tenant Protected routes
router.get('/subscription', requireAuth, SaasController.getSubscription);
router.post('/subscription/switch-plan', requireAuth, SaasController.switchPlan);

// Super Admin Platform Control Plane (Protected)
router.get('/admin/metrics', requireAuth, requireSuperAdmin, SaasController.getPlatformMetrics);
router.get('/admin/tenants', requireAuth, requireSuperAdmin, SaasController.getPlatformTenants);
router.put('/admin/tenants/:id/subscription', requireAuth, requireSuperAdmin, validate(updateTenantSubscriptionSchema), SaasController.updateTenantSubscription);

export default router;
