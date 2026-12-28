import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import { z } from 'zod';

import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const router = Router();

// A whole work place often shares one internet address, so only wrong tries count:
// 10 for one email from one address, and 100 for the address.
const wrongLogins = {
  windowMs: 15 * 60 * 1000, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many wrong tries. Wait 15 minutes and try again.' }
};
const loginLimiters = [
  rateLimit({ ...wrongLogins, max: 100 }),
  rateLimit({ ...wrongLogins, max: 10, keyGenerator: (req) => `${ipKeyGenerator(req.ip || '')} ${String(req.body?.email).toLowerCase()}` })
];

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many tries. Wait 15 minutes, then try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters')
  })
});

const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address')
  })
});

const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    token: z.string().min(1, 'Reset token is required'),
    newPassword: z.string().min(6, 'Password must be at least 6 characters')
  })
});

router.post('/login', ...loginLimiters, validate(loginSchema), AuthController.login);
router.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), AuthController.forgotPassword);
router.post('/reset-password', passwordResetLimiter, validate(resetPasswordSchema), AuthController.resetPassword);
router.post('/refresh', AuthController.refresh);
router.post('/logout', AuthController.logout);
router.get('/me', requireAuth, AuthController.me);
router.put('/profile-image', requireAuth, AuthController.updateProfileImage);

export default router;
