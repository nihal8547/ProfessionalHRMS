import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requirePermission, requireRoles } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { LetterService } from '../services/letter.service';

const router = Router();

const paragraph = z.string().max(4000);
const issueSchema = z.object({
  body: z.object({
    employeeId: z.string().min(1, 'Choose a person'),
    letterType: z.enum(['SALARY_CERTIFICATE', 'NOC_DRIVING', 'NOC_VISA', 'EXPERIENCE_CERT']),
    requestId: z.string().min(1).nullish(),
    content: z.object({
      reference: z.string().max(60),
      date: z.string().max(40),
      language: z.enum(['EN', 'AR', 'BILINGUAL']),
      addressee: z.object({ en: z.string().max(200), ar: z.string().max(200) }),
      title: z.object({ en: z.string().max(200), ar: z.string().max(200) }),
      body: z.object({ en: paragraph, ar: paragraph }),
      salary: z.array(z.object({ en: z.string().max(80), ar: z.string().max(80), amount: z.number() })).max(10).nullable()
    })
  })
});

router.use(requireAuth);
router.use(requireRoles(['HR_MANAGER']));

router.get('/requests', requirePermission('letters', 'read'), async (req, res, next) => {
  try {
    res.json({ success: true, data: await LetterService.getWaiting(req.user!.companyId) });
  } catch (error) {
    next(error);
  }
});

router.post('/issue', requirePermission('letters', 'write'), validate(issueSchema), async (req, res, next) => {
  try {
    const letter = await LetterService.issue(req.user!.companyId, req.user!, req.body);
    res.status(201).json({ success: true, data: letter, message: 'The letter is in the staff app now.' });
  } catch (error) {
    next(error);
  }
});

export default router;
