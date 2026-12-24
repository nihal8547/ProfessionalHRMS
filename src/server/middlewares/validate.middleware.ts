import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';

export const validate = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages = error.errors.map(e => {
          const field = e.path.filter(p => p !== 'body' && p !== 'query' && p !== 'params').join('.');
          return field ? `${field}: ${e.message}` : e.message;
        }).join(', ');

        return res.status(400).json({
          success: false,
          message: errorMessages || 'Validation failed. Please verify your inputs.',
          errors: error.errors,
        });
      }
      next(error);
    }
  };
};
