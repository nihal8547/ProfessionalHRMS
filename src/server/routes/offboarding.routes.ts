import { Router } from 'express';
import { OffboardingController } from '../controllers/offboarding.controller';
import { requireAuth, requireRoles } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { 
  initiateOffboardingSchema, 
  updateOffboardingStatusSchema, 
  updateOffboardingRecordSchema,
  deleteOffboardingRecordSchema,
  createFlightTicketSchema, 
  updateFlightTicketSchema,
  deleteFlightTicketSchema
} from '../schemas/offboarding.schema';

const router = Router();

// Only HR and Super Admin can manage offboarding and tickets
router.use(requireAuth);
router.use(requireRoles(['HR_MANAGER', 'SUPER_ADMIN']));

// Offboarding Routes
router.post('/', validate(initiateOffboardingSchema), OffboardingController.initiateOffboarding);
router.get('/', OffboardingController.getOffboardingRecords);
router.patch('/:id/status', validate(updateOffboardingStatusSchema), OffboardingController.updateOffboardingStatus);
router.put('/:id', validate(updateOffboardingRecordSchema), OffboardingController.updateOffboardingRecord);
router.delete('/:id', validate(deleteOffboardingRecordSchema), OffboardingController.deleteOffboardingRecord);

// Ticket Routes
router.post('/tickets', validate(createFlightTicketSchema), OffboardingController.createFlightTicket);
router.get('/tickets', OffboardingController.getFlightTickets);
router.put('/tickets/:id', validate(updateFlightTicketSchema), OffboardingController.updateFlightTicket);
router.patch('/tickets/:id', validate(updateFlightTicketSchema), OffboardingController.updateFlightTicket);
router.delete('/tickets/:id', validate(deleteFlightTicketSchema), OffboardingController.deleteFlightTicket);

export default router;
