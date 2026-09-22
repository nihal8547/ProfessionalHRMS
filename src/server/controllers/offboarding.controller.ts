import { Request, Response, NextFunction } from 'express';
import { OffboardingService } from '../services/offboarding.service';

export class OffboardingController {
  public static async initiateOffboarding(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const record = await OffboardingService.initiateOffboarding(companyId, req.body);
      res.status(201).json({ success: true, data: record });
    } catch (error) {
      next(error);
    }
  }

  public static async getOffboardingRecords(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const records = await OffboardingService.getOffboardingRecords(companyId);
      res.status(200).json({ success: true, data: records });
    } catch (error) {
      next(error);
    }
  }

  public static async updateOffboardingStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const record = await OffboardingService.updateOffboardingStatus(companyId, id, req.body);
      res.status(200).json({ success: true, data: record });
    } catch (error) {
      next(error);
    }
  }

  public static async updateOffboardingRecord(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const record = await OffboardingService.updateOffboardingRecord(companyId, id, req.body);
      res.status(200).json({ success: true, data: record });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteOffboardingRecord(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      await OffboardingService.deleteOffboardingRecord(companyId, id);
      res.status(200).json({ success: true, message: 'Offboarding record deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Tickets
  public static async createFlightTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const ticket = await OffboardingService.createFlightTicket(companyId, req.body);
      res.status(201).json({ success: true, data: ticket });
    } catch (error) {
      next(error);
    }
  }

  public static async getFlightTickets(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const tickets = await OffboardingService.getFlightTickets(companyId);
      res.status(200).json({ success: true, data: tickets });
    } catch (error) {
      next(error);
    }
  }

  public static async updateFlightTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      const ticket = await OffboardingService.updateFlightTicket(companyId, id, req.body);
      res.status(200).json({ success: true, data: ticket });
    } catch (error) {
      next(error);
    }
  }

  public static async deleteFlightTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const companyId = req.user!.companyId;
      const { id } = req.params;
      await OffboardingService.deleteFlightTicket(companyId, id);
      res.status(200).json({ success: true, message: 'Flight ticket deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
}
