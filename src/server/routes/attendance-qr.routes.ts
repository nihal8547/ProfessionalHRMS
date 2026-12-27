import { Router } from 'express';
import { AttendanceQrController } from '../controllers/attendance-qr.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { qrSettingsSchema, workPlaceSchema } from '../schemas/attendance-qr.schema';

const router = Router();

// The screen at the gate has its own key instead of a login. The key can only read the current code.
router.get('/screen', AttendanceQrController.showOnScreen);

router.use(requireAuth);

// The default Employee role holds attendance read and write, so showing the code needs "approve".
const canShow = requirePermission('attendance', 'approve');
router.get('/', canShow, AttendanceQrController.overview);
router.get('/places/:id/code', canShow, AttendanceQrController.show);

const canSetUp = requirePermission('settings', 'write');
router.get('/setup', canSetUp, AttendanceQrController.overview);
router.get('/refused', canSetUp, AttendanceQrController.refusedScans);
router.put('/settings', canSetUp, validate(qrSettingsSchema), AttendanceQrController.setSettings);
router.post('/places', canSetUp, validate(workPlaceSchema), AttendanceQrController.createPlace);
router.put('/places/:id', canSetUp, validate(workPlaceSchema), AttendanceQrController.updatePlace);
router.delete('/places/:id', canSetUp, AttendanceQrController.deletePlace);
router.post('/places/:id/screen-key', canSetUp, AttendanceQrController.createScreenKey);
router.delete('/places/:id/screen-key', canSetUp, AttendanceQrController.removeScreenKey);

export default router;
