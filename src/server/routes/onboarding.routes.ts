import { Router } from 'express';
import { OnboardingController } from '../controllers/onboarding.controller';
import { requireAuth, requirePermission } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createCandidateSchema, updateCandidateStatusSchema, updateChecklistSchema, updateCandidateSchema } from '../schemas/onboarding.schema';

const router = Router();

router.use(requireAuth);

router.post(
  '/',
  requirePermission('employees', 'write'), // HR permissions required
  validate(createCandidateSchema),
  OnboardingController.createCandidate
);

router.get(
  '/',
  requirePermission('employees', 'read'),
  OnboardingController.getCandidates
);

router.get(
  '/:id',
  requirePermission('employees', 'read'),
  OnboardingController.getCandidateDetails
);

router.put(
  '/:id',
  requirePermission('employees', 'write'),
  validate(updateCandidateSchema),
  OnboardingController.updateCandidate
);

router.delete(
  '/:id',
  requirePermission('employees', 'write'),
  OnboardingController.deleteCandidate
);

router.patch(
  '/:id/status',
  requirePermission('employees', 'write'),
  validate(updateCandidateStatusSchema),
  OnboardingController.updateStatus
);

router.patch(
  '/:candidateId/checklist',
  requirePermission('employees', 'write'),
  validate(updateChecklistSchema),
  OnboardingController.updateChecklist
);

export default router;
