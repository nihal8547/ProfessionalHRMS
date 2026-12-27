import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import bcrypt from 'bcryptjs';
import { RoleService } from '../services/role.service';
import '../middlewares/auth.middleware';

const userSelectSafe = {
  id: true,
  email: true,
  roleId: true,
  companyId: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  role: true,
  employee: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      empCode: true,
      designation: true,
      department: true
    }
  }
};

export const getUsers = async (req: Request, res: Response) => {
  try {
    const isSuperAdmin = (req as any).user?.isSuperAdmin || (req as any).user?.companyId === 'PLATFORM_SUPER_ADMIN';
    const companyId = (req as any).user!.companyId;

    // Filter out Developer/SuperAdmin accounts so they never surface in public/user lists
    const where: any = {
      email: {
        notIn: ['admin@webbea.qa', 'developer@webbea.qa']
      }
    };

    if (!isSuperAdmin || (companyId && companyId !== 'PLATFORM_SUPER_ADMIN')) {
      where.companyId = companyId;
    }

    const users = await prisma.user.findMany({
      where,
      select: userSelectSafe,
      orderBy: { createdAt: 'desc' }
    });

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const isSuperAdmin = (req as any).user?.isSuperAdmin || (req as any).user?.companyId === 'PLATFORM_SUPER_ADMIN';
    const companyId = (isSuperAdmin && req.body.companyId) ? req.body.companyId : (req as any).user!.companyId;
    const { email, password, roleId, isActive } = req.body;
    
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let finalRoleId = roleId || null;
    if (!finalRoleId && companyId && companyId !== 'PLATFORM_SUPER_ADMIN') {
      const defaultRole = await RoleService.getDefaultEmployeeRole(companyId);
      if (defaultRole) {
        finalRoleId = defaultRole.id;
      }
    }

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        roleId: finalRoleId,
        companyId,
        isActive: isActive !== undefined ? isActive : true
      } as any,
      select: userSelectSafe
    });

    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = (req as any).user!.companyId;
    const { roleId, isActive } = req.body;

    // Verify user belongs to same company
    const existing = await prisma.user.findFirst({
      where: { id, companyId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'User not found in your company' });
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        roleId: roleId !== undefined ? (roleId || null) : undefined,
        isActive: isActive !== undefined ? isActive : undefined
      } as any,
      select: userSelectSafe
    });

    res.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = (req as any).user!.companyId;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Verify user belongs to same company
    const existing = await prisma.user.findFirst({
      where: { id, companyId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'User not found in your company' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword, passwordChangedAt: new Date() }
    });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const isSuperAdmin = (req as any).user?.isSuperAdmin || (req as any).user?.companyId === 'PLATFORM_SUPER_ADMIN';
    const companyId = (req as any).user!.companyId;
    const currentUserId = (req as any).user!.id;

    if (id === currentUserId) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }

    const existing = await prisma.user.findFirst({
      where: isSuperAdmin && companyId === 'PLATFORM_SUPER_ADMIN' ? { id } : { id, companyId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'User not found in your company' });
    }

    await prisma.user.delete({ where: { id } });
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};
