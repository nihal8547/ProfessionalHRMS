import { NextFunction, Request, Response, Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Login } from '../lib/access';
import { requireAuth } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';
import { validate } from '../middlewares/validate.middleware';
import { daysSchema, passwordSchema, profileSchema, requestSchemas } from '../schemas/staff-app.schema';
import { StaffAppService } from '../services/staff-app.service';
import { RequestKind } from '../services/staff-news.service';
import { StaffRequestService } from '../services/staff-request.service';

/** Everything the staff mobile app reads and sends, except sign in, photos (/upload) and the QR scan (/ess). */
const router = Router();
router.use(requireAuth);

const answer = (work: (login: Login, req: Request) => Promise<unknown>, status = 200) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.status(status).json({ success: true, data: (await work(req.user!, req)) ?? null });
    } catch (error) {
      next(error);
    }
  };

router.get('/home', answer((login) => StaffAppService.home(login)));
router.get('/me', answer((login) => StaffAppService.summary(login)));
router.put('/me', validate(profileSchema), answer((login, req) => StaffAppService.updateProfile(login, profileSchema.parse(req).body)));
router.get('/days', validate(daysSchema), answer(async (login, req) =>
  StaffAppService.days(await StaffAppService.me(login), String(req.query.from), String(req.query.to))));
router.get('/payslips', answer((login) => StaffAppService.payslips(login)));
router.get('/papers', answer((login) => StaffAppService.papers(login)));
router.get('/paper-head', answer((login) => StaffAppService.paperHead(login)));
router.get('/reviews', answer((login) => StaffAppService.reviews(login)));
router.get('/news', answer((login) => StaffAppService.news(login)));
router.post('/news/read', answer((login) => StaffAppService.markNewsRead(login)));

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => req.user!.id,
  message: { success: false, message: 'Too many tries. Wait 15 minutes and try again.' }
});
router.post('/password', passwordLimiter, validate(passwordSchema), answer((login, req) =>
  StaffAppService.changePassword(login, req.body.current, req.body.next)));

router.get('/requests', answer((login) => StaffRequestService.list(login)));
router.post('/requests/leave', answer((login, req) => StaffRequestService.askLeave(login, requestSchemas.leave.parse(req.body)), 201));
router.post('/requests/overtime', answer((login, req) => StaffRequestService.askOvertime(login, requestSchemas.overtime.parse(req.body)), 201));
router.post('/requests/expense', answer((login, req) => StaffRequestService.askExpense(login, requestSchemas.expense.parse(req.body)), 201));
router.post('/requests/loan', answer((login, req) => StaffRequestService.askLoan(login, requestSchemas.loan.parse(req.body)), 201));
router.post('/requests/letter', answer((login, req) => StaffRequestService.askLetter(login, requestSchemas.letter.parse(req.body)), 201));
router.post('/requests/timefix', answer((login, req) => StaffRequestService.askTimeFix(login, requestSchemas.timefix.parse(req.body)), 201));

const KINDS: RequestKind[] = ['LEAVE', 'LOAN', 'EXPENSE', 'OVERTIME', 'LETTER', 'TIMEFIX'];
router.delete('/requests/:kind/:id', answer((login, req) => {
  const kind = KINDS.find((k) => k === req.params.kind.toUpperCase());
  if (!kind) throw new AppError('Unknown request', 400);
  return StaffRequestService.cancel(login, kind, req.params.id);
}));

export default router;
