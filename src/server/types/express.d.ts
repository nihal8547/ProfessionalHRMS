import 'express';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        roleId: string | null;
        role?: string;
        companyId: string;
        isSuperAdmin?: boolean;
      };
    }
  }
}

