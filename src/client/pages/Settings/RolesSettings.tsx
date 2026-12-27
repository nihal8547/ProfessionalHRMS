import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { Button, Dialog, Field, LoadingState, PageHeader, Panel, Split, Table, inputClass, textAction } from '@/components/ui';

type Permission = 'read' | 'write' | 'delete' | 'approve';
type Module = 'dashboard' | 'employees' | 'recruitment' | 'attendance' | 'overtime' | 'payroll' | 'leaves' | 'settings' | 'approvals' | 'loans' | 'expenses' | 'settlements' | 'documents' | 'letters' | 'compliance' | 'performance' | 'offboarding' | 'reports';

interface Role {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  userCount: number;
  permissions: Record<string, Permission[]>;
}

const MODULES = [
  { id: 'dashboard', label: 'Home' },
  { id: 'employees', label: 'Employees' },
  { id: 'recruitment', label: 'Hiring' },
  { id: 'approvals', label: 'Approvals' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'overtime', label: 'Overtime' },
  { id: 'leaves', label: 'Leave' },
  { id: 'performance', label: 'Reviews and warnings' },
  { id: 'payroll', label: 'Payroll and WPS' },
  { id: 'loans', label: 'Loans' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'settlements', label: 'Final settlement' },
  { id: 'offboarding', label: 'Leaving and tickets' },
  { id: 'reports', label: 'Reports' },
  { id: 'documents', label: 'Company papers' },
  { id: 'letters', label: 'Letters' },
  { id: 'compliance', label: 'Expiring papers' },
  { id: 'settings', label: 'Settings' },
];

export default function RolesSettings() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [view, setView] = useState<'list' | 'create' | 'edit'>('list');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const [roleToDelete, setRoleToDelete] = useState<string | null>(null);

  // Form states for Create/Edit
  const [roleName, setRoleName] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});
  
  // Form states for Assign
  const [selectedUserId, setSelectedUserId] = useState('');

  const fetchRoles = async () => {
    try {
      setIsLoading(true);
      const { data } = await api.get('/roles');
      setRoles(data);
      setSelectedRole((current) => data.find((r: Role) => r.id === current?.id) || current);
    } catch (error) {
      console.error('Failed to fetch roles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      // Assuming GET /employees returns employees with their userId embedded or we can link them
      const { data } = await api.get('/employees?limit=1000');
      setEmployees(data.data || []);
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    }
  };

  useEffect(() => {
    fetchRoles();
    fetchEmployees();
  }, []);

  const handleCreateRole = () => {
    setSelectedRole(null);
    setRoleName('');
    setRoleDescription('');
    setPermissions({});
    setView('create');
  };

  const handleEditRole = (role: Role) => {
    setSelectedRole(role);
    setRoleName(role.name || '');
    setRoleDescription(role.description || '');
    setPermissions(role.permissions || {});
    setSelectedUserId('');
    setView('edit');
  };

  const togglePermission = (module: string, permission: string) => {
    setPermissions(prev => {
      const modPerms = prev[module] || [];
      if (modPerms.includes(permission)) {
        return { ...prev, [module]: modPerms.filter(p => p !== permission) };
      } else {
        return { ...prev, [module]: [...modPerms, permission] };
      }
    });
  };

  const saveRole = async () => {
    if (!roleName) return toast({ title: 'Write a name for the role', type: 'error' });
    
    try {
      const payload = {
        name: roleName,
        description: roleDescription,
        permissions
      };

      if (view === 'create') {
        await api.post('/roles', payload);
      } else if (view === 'edit' && selectedRole) {
        await api.put(`/roles/${selectedRole.id}`, payload);
      }
      
      toast({ title: 'Role saved', type: 'success' });
      await fetchRoles();
      setView('list');
    } catch (error) {
      console.error('Failed to save role:', error);
      toast({ title: 'The role was not saved', type: 'error' });
    }
  };

  const confirmDeleteRole = async () => {
    if (!roleToDelete) return;
    try {
      await api.delete(`/roles/${roleToDelete}`);
      toast({ title: 'Role deleted', type: 'success' });
      await fetchRoles();
    } catch (error) {
      console.error('Failed to delete role:', error);
      toast({ title: 'The role was not deleted', type: 'error' });
    } finally {
      setRoleToDelete(null);
    }
  };

  const assignRoleToUser = async () => {
    if (!selectedRole || !selectedUserId) return toast({ title: 'Choose a person first', type: 'error' });
    try {
      await api.post(`/roles/${selectedRole.id}/assign`, { userId: selectedUserId });
      toast({ title: 'Role given', type: 'success' });
      await fetchRoles(); // update counts
      setView('list');
    } catch (error) {
      console.error('Failed to assign role:', error);
      toast({ title: 'The role was not given', type: 'error' });
    }
  };

  // Open the first role, so the page never starts empty.
  useEffect(() => {
    if (view === 'list' && roles.length) handleEditRole(roles.find((r) => r.id === selectedRole?.id) || roles[0]);
  }, [roles, view]);

  const isSuperAdmin = !!selectedRole?.isSystem && selectedRole.name === 'Super Admin';
  // Only a person with a login can hold a role.
  const withLogin = employees.filter((e) => e.user?.id || e.userId);
  const canDelete = selectedRole && !selectedRole.isSystem && selectedRole.name.toLowerCase() !== 'employee';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Who can do what"
        description="A role is a set of permissions. Tick what this role may do."
        actions={<Button onClick={handleCreateRole}><Plus className="mr-2 h-4 w-4" />New role</Button>}
      />
      {isLoading && roles.length === 0 ? <LoadingState /> : (
        <Split
          aside={
            <>
              <Panel title="Roles">
                <div className="-mx-2 space-y-1">
                  {roles.map((role) => {
                    const active = view === 'edit' && role.id === selectedRole?.id;
                    return (
                      <button key={role.id} type="button" aria-pressed={active} onClick={() => handleEditRole(role)} className={`w-full rounded-lg px-3 py-2.5 text-left text-sm ${active ? 'bg-soft text-soft-foreground' : 'hover:bg-muted'}`}>
                        <span className="block font-medium">{role.name}</span>
                        <span className="block text-xs opacity-80">{[role.description, `${role.userCount} ${role.userCount === 1 ? 'person' : 'people'}`].filter(Boolean).join(', ')}</span>
                      </button>
                    );
                  })}
                </div>
              </Panel>
              {view === 'edit' && selectedRole && (
                <Panel title="Give this role to someone">
                  <p className="-mt-2 mb-4 text-sm text-muted-foreground">It takes the place of the role they have now.</p>
                  <Field label="Person">
                    <select className={inputClass} value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)}>
                      <option value="">Choose a person</option>
                      {withLogin.map((emp) => <option key={emp.id} value={emp.user?.id || emp.userId}>{emp.firstName} {emp.lastName}, {emp.empCode}</option>)}
                    </select>
                  </Field>
                  {withLogin.length < employees.length && <p className="mt-2 text-xs text-muted-foreground">Only people with a login are listed.</p>}
                  <Button variant="outline" className="mt-4 w-full" disabled={!selectedUserId} onClick={assignRoleToUser}>Give this role</Button>
                </Panel>
              )}
            </>
          }
        >
          <Panel
            title={view === 'create' ? 'New role' : selectedRole?.name || ''}
            actions={view === 'edit' && canDelete ? <button type="button" className={`${textAction} text-bad-foreground`} onClick={() => setRoleToDelete(selectedRole.id)}>Delete role</button> : undefined}
          >
            <div className="mb-5 grid gap-5 sm:grid-cols-2">
              <Field label="Role name" hint={selectedRole?.isSystem ? 'This role came with the app, so its name stays.' : undefined}><input type="text" className={inputClass} value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="Payroll assistant" disabled={selectedRole?.isSystem} /></Field>
              <Field label="What is it for?"><input type="text" className={inputClass} value={roleDescription} onChange={(e) => setRoleDescription(e.target.value)} placeholder="Prepares salaries and loans" /></Field>
            </div>
            <Table minWidth={520} head={['Page', ...['See', 'Add and edit', 'Delete', 'Approve'].map((t) => <span key={t} className="block text-center">{t}</span>)]}>
              {MODULES.map((module) => (
                <tr key={module.id}>
                  <td>{module.label}</td>
                  {([['read', 'see'], ['write', 'add and edit'], ['delete', 'delete'], ['approve', 'approve']] as const).map(([perm, word]) => (
                    <td key={perm} className="!p-0 text-center">
                      <label className="inline-flex h-11 w-11 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`${module.label}: ${word}`}
                          className="h-5 w-5 rounded border-input accent-primary"
                          checked={isSuperAdmin || (permissions[module.id] || []).includes(perm)}
                          onChange={() => togglePermission(module.id, perm)}
                          disabled={isSuperAdmin}
                        />
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </Table>
            <p className="mt-4 text-sm text-muted-foreground">Approve on Attendance also lets a role show the attendance QR code.</p>
            {isSuperAdmin
              ? <p className="mt-5 text-sm text-muted-foreground">This role can always do everything.</p>
              : (
                <div className="mt-5 flex gap-3">
                  <Button onClick={saveRole}>{view === 'create' ? 'Add role' : 'Save role'}</Button>
                  <Button variant="ghost" onClick={() => (view === 'create' ? setView('list') : selectedRole && handleEditRole(selectedRole))}>Cancel</Button>
                </div>
              )}
          </Panel>
        </Split>
      )}

      <Dialog
        open={!!roleToDelete}
        onClose={() => setRoleToDelete(null)}
        title="Delete this role?"
        footer={<><Button variant="outline" onClick={() => setRoleToDelete(null)}>Keep it</Button><Button variant="destructive" onClick={confirmDeleteRole}>Delete role</Button></>}
      >
        <p className="text-sm text-muted-foreground">You cannot undo this. People who have this role lose what it lets them do.</p>
      </Dialog>
    </div>
  );
}
