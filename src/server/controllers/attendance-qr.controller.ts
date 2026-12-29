import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middlewares/error.middleware';
import { AttendanceQrService } from '../services/attendance-qr.service';

/** The platform admin has no company of their own, so they must open one first. */
const companyOf = (req: Request) => {
  const companyId = req.user!.companyId;
  if (!companyId || companyId === 'PLATFORM_SUPER_ADMIN') {
    throw new AppError('Choose a company first. Each QR code belongs to one company.', 400);
  }
  return companyId;
};

/** The code the screen has now, by id. The code itself stays out of the address, because addresses are logged. */
const shownId = (req: Request) => (typeof req.query.shown === 'string' ? req.query.shown : undefined);

const handle = (work: (req: Request) => Promise<unknown>, status = 200) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await work(req);
      res.set('Cache-Control', 'no-store').status(status).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  };

export const AttendanceQrController = {
  overview: handle((req) => AttendanceQrService.overview(companyOf(req))),
  setSettings: handle((req) => AttendanceQrService.setQrOnly(companyOf(req), req.body.qrOnly)),
  createPlace: handle((req) => AttendanceQrService.createPlace(companyOf(req), req.body), 201),
  updatePlace: handle((req) => AttendanceQrService.updatePlace(companyOf(req), req.params.id, req.body)),
  deletePlace: handle((req) => AttendanceQrService.deletePlace(companyOf(req), req.params.id)),
  createScreenKey: handle((req) => AttendanceQrService.createScreenKey(companyOf(req), req.params.id), 201),
  removeScreenKey: handle((req) => AttendanceQrService.removeScreenKey(companyOf(req), req.params.id)),
  show: handle((req) => AttendanceQrService.showForCompany(companyOf(req), req.params.id, shownId(req))),
  refusedScans: handle((req) => AttendanceQrService.refusedScans(companyOf(req))),
  showOnScreen: handle((req) => AttendanceQrService.showForScreen(String(req.headers['x-screen-key'] || ''), shownId(req)))
};
