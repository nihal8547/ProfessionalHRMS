import { Router } from 'express';
import { getUsers, createUser, updateUser, resetPassword, deleteUser } from '../controllers/user.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createUserSchema, updateUserSchema, resetPasswordSchema } from '../schemas/user.schema';

const router = Router();

// Apply auth middleware to all user routes
router.use(requireAuth);

router.get('/', requirePermission('settings', 'read'), getUsers);
router.post('/', requirePermission('settings', 'write'), validate(createUserSchema), createUser);
router.put('/:id', requirePermission('settings', 'write'), validate(updateUserSchema), updateUser);
router.put('/:id/reset-password', requirePermission('settings', 'write'), validate(resetPasswordSchema), resetPassword);
router.delete('/:id', requirePermission('settings', 'write'), deleteUser);

export default router;
