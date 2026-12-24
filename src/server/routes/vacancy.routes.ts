import { Router } from 'express';
import { VacancyController } from '../controllers/vacancy.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', VacancyController.getCompanyVacancies);
router.post('/', VacancyController.createVacancy);
router.put('/:id', VacancyController.updateVacancy);
router.delete('/:id', VacancyController.deleteVacancy);

export default router;
