import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { RealtimeService } from '../services/realtime.service';
import { logger } from '../utils/logger';

const router = Router();

/**
 * SSE Real-Time Stream Endpoint
 * GET /api/v1/realtime/stream?token=<accessToken>
 */
router.get('/stream', (req: Request, res: Response) => {
  // Extract token from query param, auth header, or cookies
  let token: string | undefined = undefined;

  if (typeof req.query.token === 'string') {
    token = req.query.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    res.status(401).json({ success: false, message: 'Authentication required for real-time stream' });
    return;
  }

  let decoded: any;
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch (err) {
    res.status(401).json({ success: false, message: 'Invalid or expired real-time authentication token' });
    return;
  }

  const userId = decoded.id;
  const companyId = decoded.companyId;
  const isSuperAdmin = decoded.role === 'SUPER_ADMIN' || decoded.isSuperAdmin || companyId === 'PLATFORM_SUPER_ADMIN';

  // Setup SSE Headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable proxy buffering for Nginx
  res.flushHeaders?.();

  const clientId = `${userId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  RealtimeService.addClient(clientId, {
    companyId,
    userId,
    isSuperAdmin,
    res
  });

  // Handle client disconnection
  req.on('close', () => {
    RealtimeService.removeClient(clientId);
  });
});

/**
 * Health check / Active connections count
 * GET /api/v1/realtime/stats
 */
router.get('/stats', (req: Request, res: Response) => {
  res.json({
    success: true,
    activeConnections: RealtimeService.getActiveCount()
  });
});

export default router;
