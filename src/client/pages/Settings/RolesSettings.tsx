import { useState, useEffect } from 'react';
import { ShieldCheck, Plus, Users, Edit2, Trash2, Save, UserPlus, X, AlertTriangle } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';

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
  { id: 'dashboard', label: 'Dashboard Overview' },
  { id: 'employees', label: 'Employee Directory & Profiles' },
  { id: 'recruitment', label: 'Recruitment' },
  { id: 'approvals', label: 'Approvals Inbox' },
  { id: 'attendance', label: 'Time & Attendance' },
  { id: 'overtime', label: 'Overtime Management' },
  { id: 'leaves', label: 'Leave & Absence Management' },
  { id: 'performance', label: 'Performance & Appraisals' },
  { id: 'payroll', label: 'Payroll & WPS' },
  { id: 'loans', label: 'Loans & Advances' },
  { id: 'expenses', label: 'Expenses & Claims' },
  { id: 'settlements', label: 'Final Settlements' },
  { id: 'offboarding', label: 'Offboarding & Tickets' },
  { id: 'reports', label: 'Reports & Analytics' },
  { id: 'documents', label: 'Company Documents' },
  { id: 'letters', label: 'Letters & NOCs' },
  { id: 'compliance', label: 'Compliance & Expiry' },
  { id: 'settings', label: 'Company Settings' },
];

export default function RolesSettings() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [view, setView] = useState<'list' | 'create' | 'edit' | 'assign'>('list');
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
    setView('edit');
  };

  const handleAssignRole = (role: Role) => {
    setSelectedRole(role);
    setSelectedUserId('');
    setView('assign');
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
    if (!roleName) return toast({ title: 'Validation Error', description: 'Role name is required', type: 'error' });
    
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
      
      toast({ title: 'Success', description: 'Role saved successfully', type: 'success' });
      await fetchRoles();
      setView('list');
    } catch (error) {
      console.error('Failed to save role:', error);
      toast({ title: 'Error', description: 'Failed to save role', type: 'error' });
    }
  };

  const confirmDeleteRole = async () => {
    if (!roleToDelete) return;
    try {
      await api.delete(`/roles/${roleToDelete}`);
      toast({ title: 'Success', description: 'Role deleted successfully', type: 'success' });
      await fetchRoles();
    } catch (error) {
      console.error('Failed to delete role:', error);
      toast({ title: 'Error', description: 'Failed to delete role', type: 'error' });
    } finally {
      setRoleToDelete(null);
    }
  };

  const assignRoleToUser = async () => {
    if (!selectedRole || !selectedUserId) return toast({ title: 'Validation Error', description: 'Select an employee first', type: 'error' });
    try {
      await api.post(`/roles/${selectedRole.id}/assign`, { userId: selectedUserId });
      toast({ title: 'Success', description: 'Role assigned successfully!', type: 'success' });
      await fetchRoles(); // update counts
      setView('list');
    } catch (error) {
      console.error('Failed to assign role:', error);
      toast({ title: 'Error', description: 'Failed to assign role', type: 'error' });
    }
  };

  if (isLoading) {
    return <div className="p-8 flex justify-center">Loading Roles...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <ShieldCheck className="h-6 w-6 mr-2 text-primary" />
            Roles & Permissions
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage system roles, configure granular access permissions, and assign users.
          </p>
        </div>
        {view === 'list' && (
          <button 
            onClick={handleCreateRole}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create New Role
          </button>
        )}
      </div>

      {view === 'list' && (
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          {/* Mobile Role Card View */}
          <div className="sm:hidden divide-y divide-border">
            {roles.map((role) => (
              <div key={role.id} className="p-3.5 space-y-2 bg-card">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-foreground text-xs">{role.name}</span>
                    {role.isSystem && (
                      <span className="px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800 text-[9px] font-bold tracking-wide dark:bg-blue-900/30 dark:text-blue-400">
                        SYSTEM
                      </span>
                    )}
                  </div>
                  <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-muted text-foreground text-[11px] font-medium">
                    <Users className="h-3 w-3 mr-1" />
                    {role.userCount} users
                  </div>
                </div>

                {role.description && (
                  <p className="text-xs text-muted-foreground">{role.description}</p>
                )}

                <div className="flex items-center justify-end gap-1 pt-1 border-t border-border/40">
                  <button 
                    onClick={() => handleAssignRole(role)}
                    className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors border border-border"
                    title="Assign Users"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                  </button>
                  <button 
                    onClick={() => handleEditRole(role)}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors border border-border"
                    title="Edit Role"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  {!role.isSystem && role.name.toLowerCase() !== 'employee' && (
                    <button 
                      onClick={() => setRoleToDelete(role.id)}
                      className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors border border-border"
                      title="Delete Role"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
            <table className="w-full text-sm text-left min-w-[550px]">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-semibold">Role Name</th>
                  <th className="px-6 py-4 font-semibold">Description</th>
                  <th className="px-6 py-4 font-semibold text-center">Assigned Users</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {roles.map((role) => (
                  <tr key={role.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <span className="font-semibold text-foreground">{role.name}</span>
                        {role.isSystem && (
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold tracking-wide dark:bg-blue-900/30 dark:text-blue-400">
                            SYSTEM
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{role.description}</td>
                    <td className="px-6 py-4 text-center">
                      <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-muted text-foreground font-medium">
                        <Users className="h-3 w-3 mr-1.5" />
                        {role.userCount}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end space-x-2">
                        <button 
                          onClick={() => handleAssignRole(role)}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors border border-border"
                          title="Assign Users"
                        >
                          <UserPlus className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleEditRole(role)}
                          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors border border-border"
                          title="Edit Role"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {!role.isSystem && role.name.toLowerCase() !== 'employee' && (
                          <button 
                            onClick={() => setRoleToDelete(role.id)}
                            className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors border border-border"
                            title="Delete Role"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(view === 'create' || view === 'edit') && (
        <div className="space-y-6">
          <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="bg-muted/30 px-6 py-4 border-b border-border flex items-center">
              <ShieldCheck className="h-5 w-5 mr-2 text-primary" />
              <h2 className="font-semibold text-lg">{view === 'create' ? 'Create New Role' : `Edit Role: ${selectedRole?.name}`}</h2>
            </div>
            <div className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Role Name</label>
                  <input 
                    type="text" 
                    value={roleName}
                    onChange={e => setRoleName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md" 
                    placeholder="e.g., Payroll Assistant"
                    disabled={selectedRole?.isSystem}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Description</label>
                  <input 
                    type="text" 
                    value={roleDescription}
                    onChange={e => setRoleDescription(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md" 
                    placeholder="Brief description of this role's purpose"
                  />
                </div>
              </div>

              <div className="pt-4">
                <h3 className="text-md font-semibold mb-2">Module Permissions</h3>
                <p className="text-xs text-muted-foreground mb-3 sm:hidden">Swipe sideways to view all permissions</p>
                <div className="border border-border rounded-xl overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
                  <table className="w-full text-sm text-left min-w-[500px]">
                    <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Module</th>
                        <th className="px-4 py-3 font-semibold text-center">Read / View</th>
                        <th className="px-4 py-3 font-semibold text-center">Create / Edit</th>
                        <th className="px-4 py-3 font-semibold text-center">Delete</th>
                        <th className="px-4 py-3 font-semibold text-center">Approve</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {MODULES.map(module => (
                        <tr key={module.id} className="hover:bg-muted/10">
                          <td className="px-4 py-3 font-medium text-foreground">{module.label}</td>
                          {['read', 'write', 'delete', 'approve'].map(perm => {
                            const isSuperAdmin = selectedRole?.isSystem && selectedRole?.name === 'Super Admin';
                            const isChecked = isSuperAdmin || (permissions[module.id] || []).includes(perm);
                            
                            return (
                              <td key={perm} className="px-4 py-3 text-center">
                                <input 
                                  type="checkbox" 
                                  className="h-4 w-4 rounded text-primary focus:ring-primary cursor-pointer disabled:opacity-50"
                                  checked={isChecked}
                                  onChange={() => togglePermission(module.id, perm)}
                                  disabled={isSuperAdmin}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
            
            <div className="bg-muted/30 px-6 py-4 border-t border-border flex justify-end space-x-3">
              <button 
                onClick={() => setView('list')}
                className="px-4 py-2 border border-border rounded-lg text-foreground hover:bg-muted transition-colors font-medium"
              >
                Cancel
              </button>
              <button 
                onClick={saveRole}
                className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
              >
                <Save className="h-4 w-4 mr-2" />
                {view === 'create' ? 'Create Role' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {view === 'assign' && selectedRole && (
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="bg-muted/30 px-6 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center">
              <UserPlus className="h-5 w-5 mr-2 text-primary" />
              <h2 className="font-semibold text-lg">Assign Role: {selectedRole.name}</h2>
            </div>
            <button onClick={() => setView('list')} className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-6">
            <p className="text-sm text-muted-foreground mb-6">
              Search and select employees to assign them the <strong>{selectedRole.name}</strong> role. This will override their current role.
            </p>

            <div className="space-y-4 max-w-md">
              <div className="space-y-1">
                <label className="text-sm font-medium">Select Employee</label>
                <select 
                  className="w-full px-3 py-2 border rounded-md bg-background text-foreground"
                  value={selectedUserId}
                  onChange={e => setSelectedUserId(e.target.value)}
                >
                  <option value="">-- Select Employee --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.userId}>
                      {emp.empCode} | {emp.firstName} {emp.lastName} 
                    </option>
                  ))}
                </select>
              </div>
              <button 
                className="w-full flex items-center justify-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm disabled:opacity-50"
                onClick={assignRoleToUser}
                disabled={!selectedUserId}
              >
                <Plus className="h-4 w-4 mr-2" />
                Assign User to Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirm Delete Modal */}
      {roleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card w-full max-w-md rounded-xl shadow-lg border border-border p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center space-x-3 text-destructive mb-4">
              <div className="bg-destructive/10 p-2 rounded-full">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Confirm Deletion</h2>
            </div>
            <p className="text-muted-foreground mb-6">
              Are you sure you want to delete this role? This action cannot be undone and users currently assigned to this role might lose their permissions.
            </p>
            <div className="flex justify-end space-x-3">
              <button 
                onClick={() => setRoleToDelete(null)}
                className="px-4 py-2 border border-border rounded-lg text-foreground hover:bg-muted font-medium transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDeleteRole}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 font-medium transition-colors"
              >
                Delete Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
