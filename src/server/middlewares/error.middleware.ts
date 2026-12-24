import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

import { logger } from '../utils/logger';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // 1. Zod Validation Errors -> 400 Bad Request
  if (err instanceof ZodError) {
    const formatted = err.errors.map(e => {
      const field = e.path.filter(p => p !== 'body' && p !== 'query' && p !== 'params').join('.');
      return field ? `${field}: ${e.message}` : e.message;
    }).join(', ');
    
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: formatted || 'Validation Error',
      errors: err.errors,
    });
  }

  // 2. JSON Body Parsing Syntax Errors -> 400 Bad Request
  if (err instanceof SyntaxError && (err as any).status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      code: 'MALFORMED_JSON',
      message: 'Malformed JSON payload in request body'
    });
  }

  // 3. Prisma Known Request Errors
  if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2002') {
      const targetFields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_ENTRY',
        message: `A record with this ${targetFields} already exists in the system.`
      });
    }

    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        code: 'RECORD_NOT_FOUND',
        message: 'The requested record does not exist or has been deleted.'
      });
    }

    if (err.code === 'P2003') {
      return res.status(400).json({
        success: false,
        code: 'FOREIGN_KEY_VIOLATION',
        message: 'Invalid related record ID provided.'
      });
    }
  }

  // 3b. Prisma Schema Validation Errors
  if (err.name === 'PrismaClientValidationError') {
    logger.error('[PRISMA VALIDATION ERROR] 🚨', err.message);
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Invalid data format provided for database operation.',
      ...(process.env.NODE_ENV === 'development' && { details: err.message }),
    });
  }

  // 4. JWT Authentication Errors -> 401 Unauthorized
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      code: 'TOKEN_INVALID',
      message: 'Authentication session expired or invalid. Please sign in again.'
    });
  }

  // 5. Operational AppErrors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      code: (err as any).code || 'OPERATION_FAILED',
      message: err.message
    });
  }

  // 6. Unhandled Internal Errors -> 500
  logger.error('[UNHANDLED ERROR] 🚨', err);

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'An unexpected server error occurred. Please try again later.' 
    : (err.message || 'Internal Server Error');

  return res.status(statusCode).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
