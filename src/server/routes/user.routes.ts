import { Router } from 'express';
import { getUsers, createUser, updateUser, resetPassword } from '../controllers/user.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';

const router = Router();

// Apply auth middleware to all user routes
router.use(requireAuth);

router.get('/', requirePermission('settings', 'read'), getUsers);
router.post('/', requirePermission('settings', 'write'), createUser);
router.put('/:id', requirePermission('settings', 'write'), updateUser);
router.put('/:id/reset-password', requirePermission('settings', 'write'), resetPassword);

export default router;
