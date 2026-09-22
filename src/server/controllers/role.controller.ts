import { prisma } from '../lib/prisma';
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../middlewares/error.middleware';



export class RoleController {
  static async getRoles(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const roles = await prisma.role.findMany({
        where: { companyId },
        include: {
          permissions: true,
          _count: {
            select: { users: true }
          }
        },
        orderBy: { createdAt: 'asc' }
      });

      const formattedRoles = roles.map(r => ({
        id: r.id,
        name: r.name,
        description: r.description,
        isSystem: r.isSystem,
        userCount: r._count.users,
        permissions: r.permissions.reduce((acc: any, perm) => {
          if (!acc[perm.module]) {
            acc[perm.module] = [];
          }
          acc[perm.module].push(perm.action);
          return acc;
        }, {})
      }));

      res.json(formattedRoles);
    } catch (error) {
      console.error('Error fetching roles:', error);
      res.status(500).json({ error: 'Failed to fetch roles' });
    }
  }

  static async createRole(req: Request, res: Response) {
    try {
      const companyId = req.user!.companyId;
      const { name, description, permissions } = req.body;

      if (!name) {
        throw new AppError('Role name is required', 400);
      }

      // Convert the permissions object { 'employees': ['read', 'write'] } to flat array for DB
      const flatPermissions = [];
      if (permissions) {
        for (const [module, actions] of Object.entries(permissions)) {
          if (Array.isArray(actions)) {
            for (const action of actions) {
              flatPermissions.push({ module, action });
            }
          }
        }
      }

      const role = await prisma.role.create({
        data: {
          companyId,
          name,
          description,
          permissions: {
            create: flatPermissions
          }
        },
        include: { permissions: true }
      });

      res.status(201).json(role);
    } catch (error) {
      console.error('Error creating role:', error);
      res.status(500).json({ error: 'Failed to create role' });
    }
  }

  static async updateRole(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const companyId = req.user!.companyId;
      const { name, description, permissions } = req.body;

      const existing = await prisma.role.findFirst({ where: { id, companyId } });
      if (!existing) throw new AppError('Role not found', 404);
      // We allow updating system roles' permissions and description, but not their names.

      const flatPermissions = [];
      if (permissions) {
        for (const [module, actions] of Object.entries(permissions)) {
          if (Array.isArray(actions)) {
            for (const action of actions) {
              flatPermissions.push({ module, action });
            }
          }
        }
      }

      const role = await prisma.role.update({
        where: { id },
        data: {
          name: existing.isSystem ? existing.name : name,
          description,
          permissions: {
            deleteMany: {},
            create: flatPermissions
          }
        },
        include: { permissions: true }
      });

      res.json(role);
    } catch (error) {
      console.error('Error updating role:', error);
      if (error instanceof AppError) {
         res.status(error.statusCode).json({ error: error.message });
      } else {
         res.status(500).json({ error: 'Failed to update role' });
      }
    }
  }

  static async deleteRole(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const companyId = req.user!.companyId;

      const existing = await prisma.role.findFirst({ where: { id, companyId } });
      if (!existing) throw new AppError('Role not found', 404);
      if (existing.isSystem) throw new AppError('Cannot delete system roles', 403);

      await prisma.role.delete({ where: { id } });
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting role:', error);
      if (error instanceof AppError) {
         res.status(error.statusCode).json({ error: error.message });
      } else {
         res.status(500).json({ error: 'Failed to delete role' });
      }
    }
  }

  static async assignRole(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      const companyId = req.user!.companyId;

      const role = await prisma.role.findFirst({ where: { id, companyId } });
      if (!role) throw new AppError('Role not found', 404);

      const user = await prisma.user.findFirst({ where: { id: userId, companyId } });
      if (!user) throw new AppError('User not found', 404);

      await prisma.user.update({
        where: { id: userId },
        data: { roleId: id }
      });

      res.json({ success: true, message: 'Role assigned successfully' });
    } catch (error) {
      console.error('Error assigning role:', error);
      if (error instanceof AppError) {
         res.status(error.statusCode).json({ error: error.message });
      } else {
         res.status(500).json({ error: 'Failed to assign role' });
      }
    }
  }
}
