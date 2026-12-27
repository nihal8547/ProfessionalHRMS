import { prisma } from './prisma';
import { AppError } from '../middlewares/error.middleware';

export type Login = { id: string; roleId: string | null; companyId: string; isSuperAdmin?: boolean };

const loadRole = (login: Login) => login.roleId
  ? prisma.role.findFirst({ where: { id: login.roleId, companyId: login.companyId }, include: { permissions: true } })
  : null;

/** True for a login with no role, or with the default Employee role that every new staff member gets. */
export const isPlainStaff = async (login: Login) => {
  if (login.isSuperAdmin) return false;
  const role = await loadRole(login);
  return !role || role.name.trim().toLowerCase() === 'employee';
};

/** May this login answer requests of other people (leave, loans, expenses, overtime, letters, time)? */
export const canApprove = async (login: Login) => {
  if (login.isSuperAdmin) return true;
  const role = await loadRole(login);
  if (!role) return false;
  if (role.isSystem && role.name === 'Super Admin') return true;
  return role.permissions.some((p) => p.module === 'approvals' && (p.action === 'write' || p.action === 'approve'));
};

type Owned = { status: string; employee: { userId: string | null } };
const WAITING = ['PENDING', 'PENDING_APPROVAL'];

/**
 * Checks a change to a request (leave, loan, expense, overtime). The default Employee role has "write" on these
 * so that staff can ask. That must not let them answer: they may only change their own request while it waits.
 * Others may answer requests, but not their own.
 */
export const assertCanChange = async (login: Login, request: Owned, newStatus?: string) => {
  if (login.isSuperAdmin) return;
  const mine = request.employee.userId === login.id;
  const answers = Boolean(newStatus && newStatus !== request.status);

  if (await isPlainStaff(login) && !(await canApprove(login))) {
    if (!mine) throw new AppError('Only HR or a manager can change requests of other people.', 403);
    if (answers) throw new AppError('Only HR or a manager can answer requests.', 403);
    if (!WAITING.includes(request.status)) throw new AppError('This request is already answered, so it cannot be changed.', 400);
    return;
  }
  if (mine && answers && (await loadRole(login))?.name !== 'Super Admin') {
    throw new AppError('You cannot answer your own request.', 403);
  }
};

/** Staff ask for themselves. Asking for another person is for HR and managers. */
export const assertCanAskFor = async (login: Login, employeeIds: string[]) => {
  if (!(await isPlainStaff(login)) || await canApprove(login)) return;
  const own = await prisma.employee.findFirst({ where: { userId: login.id, companyId: login.companyId }, select: { id: true } });
  if (employeeIds.some((id) => id !== own?.id)) {
    throw new AppError('You can only send requests for yourself.', 403);
  }
};
