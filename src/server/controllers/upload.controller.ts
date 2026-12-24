import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middlewares/error.middleware';

export class UploadController {
  public static async uploadImage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        throw new AppError('No image file provided', 400);
      }

      // The URL that the frontend can use to access the uploaded image
      const filePath = `/uploads/images/${req.file.filename}`;

      res.status(200).json({
        success: true,
        data: {
          url: filePath,
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size
        }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async uploadCv(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        throw new AppError('No CV file provided', 400);
      }

      const filePath = `/uploads/cvs/${req.file.filename}`;

      res.status(200).json({
        success: true,
        data: {
          url: filePath,
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size
        }
      });
    } catch (error) {
      next(error);
    }
  }
}
