import { Router } from 'express';
import express from 'express';
import { DeviceController } from '../controllers/device.controller';
import { DevicePushController } from '../controllers/device-push.controller';
import { requireAuth, requireRoles } from '../middlewares/auth.middleware';
import { requirePlanModule } from '../middlewares/plan-guard.middleware';
import { validate } from '../middlewares/validate.middleware';
import { addDeviceSchema, updateDeviceSchema } from '../schemas/device.schema';

const router = Router();

// ADMS Cloud Push Endpoints (Public/Token Auth)
router.get('/adms/cdata', DevicePushController.handshake);
router.post('/adms/cdata', express.text({ type: '*/*' }), DevicePushController.receiveData);

// Secured API Endpoints
router.use(requireAuth);
router.use(requirePlanModule('DEVICES'));

router.get('/', requireRoles(['SUPER_ADMIN', 'HR_MANAGER']), DeviceController.getDevices);
router.post('/', requireRoles(['SUPER_ADMIN', 'HR_MANAGER']), validate(addDeviceSchema), DeviceController.addDevice);
router.put('/:id', requireRoles(['SUPER_ADMIN', 'HR_MANAGER']), validate(updateDeviceSchema), DeviceController.updateDevice);
router.delete('/:id', requireRoles(['SUPER_ADMIN', 'HR_MANAGER']), DeviceController.deleteDevice);
router.post('/:id/test-connection', requireRoles(['SUPER_ADMIN', 'HR_MANAGER']), DeviceController.testConnection);
router.post('/:id/sync-now', requireRoles(['SUPER_ADMIN', 'HR_MANAGER']), DeviceController.syncNow);
router.get('/:id/raw-logs', requireRoles(['SUPER_ADMIN', 'HR_MANAGER']), DeviceController.getRawLogs);

export default router;
