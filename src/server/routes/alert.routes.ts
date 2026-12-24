import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { prisma } from '../lib/prisma';

const router = Router();

router.use(requireAuth);

router.get('/unread-count', async (req, res, next) => {
  try {
    const companyId = req.user!.companyId;
    const count = await prisma.alertNotification.count({
      where: { companyId, isRead: false }
    });
    res.status(200).json({ success: true, count });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const companyId = req.user!.companyId;
    const alerts = await prisma.alertNotification.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      take: 50
    });
    res.status(200).json({ success: true, data: alerts });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const companyId = req.user!.companyId;
    const { id } = req.params;
    await prisma.alertNotification.updateMany({
      where: { id, companyId },
      data: { isRead: true }
    });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
