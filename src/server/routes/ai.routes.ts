import { Router } from 'express';
import { AIController } from '../controllers/ai.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

// Existing JSON response endpoint (UNCHANGED)
router.post('/chat', AIController.chat);

// NEW: Server-Sent Events streaming endpoint (token-by-token response)
router.post('/chat/stream', AIController.streamChat);

export default router;
