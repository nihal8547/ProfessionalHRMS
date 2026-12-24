import { useState, useEffect } from 'react';
import { Users, Plus, Edit2, KeyRound, Save, X, UserX, UserCheck, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';

interface Role {
  id: string;
  name: string;
}

interface User {
  id: string;
  email: string;
  isActive: boolean;
  role: Role | null;
  employee: { firstName: string; lastName: string } | null;
}

export default function UsersSettings() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [view, setView] = useState<'list' | 'create' | 'edit' | 'reset-password'>('list');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [isActive, setIsActive] = useState(true);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const { data } = await api.get('/users');
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast({ title: 'Error', description: 'Failed to fetch users', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const { data } = await api.get('/roles');
      setRoles(data);
    } catch (error) {
      console.error('Failed to fetch roles:', error);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  const handleCreateClick = () => {
    setSelectedUser(null);
    setEmail('');
    setPassword('');
    setRoleId('');
    setIsActive(true);
    setView('create');
  };

  const handleEditClick = (user: User) => {
    setSelectedUser(user);
    setRoleId(user.role?.id || '');
    setIsActive(user.isActive);
    setView('edit');
  };

  const handleResetPasswordClick = (user: User) => {
    setSelectedUser(user);
    setPassword('');
    setView('reset-password');
  };

  const handleDeleteUser = async (user: User) => {
    if (!window.confirm(`Delete user ${user.email}? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${user.id}`);
      toast({ title: 'Success', description: 'User deleted successfully', type: 'success' });
      await fetchUsers();
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.error || 'Failed to delete user', type: 'error' });
    }
  };

  const saveUser = async () => {
    try {
      if (view === 'create') {
        if (!email || !password) return toast({ title: 'Validation Error', description: 'Email and password are required', type: 'error' });
        await api.post('/users', { email, password, roleId: roleId || null, isActive });
        toast({ title: 'Success', description: 'User created successfully', type: 'success' });
      } else if (view === 'edit' && selectedUser) {
        await api.put(`/users/${selectedUser.id}`, { roleId: roleId || null, isActive });
        toast({ title: 'Success', description: 'User updated successfully', type: 'success' });
      } else if (view === 'reset-password' && selectedUser) {
        if (!password) return toast({ title: 'Validation Error', description: 'New password is required', type: 'error' });
        await api.put(`/users/${selectedUser.id}/reset-password`, { password });
        toast({ title: 'Success', description: 'Password reset successfully', type: 'success' });
      }

      await fetchUsers();
      setView('list');
    } catch (error: any) {
      console.error('Failed to save user:', error);
      toast({ title: 'Error', description: error.response?.data?.error || 'Failed to save user', type: 'error' });
    }
  };

  if (isLoading) {
    return <div className="p-8 flex justify-center">Loading Users...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center">
            <Users className="h-6 w-6 mr-2 text-primary" />
            Users
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage system users, login access, and user roles.
          </p>
        </div>
        {view === 'list' && (
          <button 
            onClick={handleCreateClick}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create User
          </button>
        )}
      </div>

      {view === 'list' && (
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          {/* Mobile User Card View */}
          <div className="sm:hidden divide-y divide-border">
            {users.map((user) => (
              <div key={user.id} className="p-3.5 space-y-2 bg-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-foreground text-xs truncate">
                      {user.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user.email}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate">{user.email}</span>
                  </div>
                  {user.isActive ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shrink-0">
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-600 border border-rose-500/20 shrink-0">
                      Inactive
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground uppercase font-medium">Role:</span>
                    {user.role ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-secondary text-secondary-foreground">
                        {user.role.name}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-[11px] italic">No Role</span>
                    )}
                  </div>

                  <div className="flex items-center space-x-1">
                    <button 
                      onClick={() => handleResetPasswordClick(user)}
                      className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors border border-border"
                      title="Reset Password"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                    </button>
                    <button 
                      onClick={() => handleEditClick(user)}
                      className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors border border-border"
                      title="Edit User"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button 
                      onClick={() => handleDeleteUser(user)}
                      className="p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors border border-border"
                      title="Delete User"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {users.length === 0 && (
              <div className="p-8 text-center text-muted-foreground text-xs">
                No users found.
              </div>
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
            <table className="w-full text-sm text-left min-w-[550px]">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-semibold">User</th>
                  <th className="px-6 py-4 font-semibold">Role</th>
                  <th className="px-6 py-4 font-semibold text-center">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">
                          {user.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user.email}
                        </span>
                        {user.employee && <span className="text-xs text-muted-foreground">{user.email}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {user.role ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-secondary text-secondary-foreground">
                          {user.role.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs italic">No Role</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {user.isActive ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          <UserCheck className="h-3 w-3 mr-1" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 border border-rose-500/20">
                          <UserX className="h-3 w-3 mr-1" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end space-x-2">
                        <button 
                          onClick={() => handleResetPasswordClick(user)}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors border border-border"
                          title="Reset Password"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleEditClick(user)}
                          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors border border-border"
                          title="Edit User"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteUser(user)}
                          className="p-2 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors border border-border"
                          title="Delete User"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view !== 'list' && (
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="bg-muted/30 px-6 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-lg flex items-center">
              {view === 'create' && <><Plus className="h-5 w-5 mr-2 text-primary" /> Create User</>}
              {view === 'edit' && <><Edit2 className="h-5 w-5 mr-2 text-primary" /> Edit User Access</>}
              {view === 'reset-password' && <><KeyRound className="h-5 w-5 mr-2 text-primary" /> Reset Password</>}
            </h2>
            <button onClick={() => setView('list')} className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="p-6 space-y-6">
            
            {view === 'create' && (
              <div className="space-y-4 max-w-md">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Email Address</label>
                  <input 
                    type="email" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background text-foreground" 
                    placeholder="user@example.com"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Password</label>
                  <input 
                    type="password" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background text-foreground" 
                    placeholder="Enter strong password"
                  />
                </div>
              </div>
            )}

            {view === 'reset-password' && (
              <div className="space-y-4 max-w-md">
                <p className="text-sm text-muted-foreground">
                  Resetting password for: <span className="font-medium text-foreground">{selectedUser?.email}</span>
                </p>
                <div className="space-y-1">
                  <label className="text-sm font-medium">New Password</label>
                  <input 
                    type="password" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background text-foreground" 
                    placeholder="Enter new strong password"
                  />
                </div>
              </div>
            )}

            {(view === 'create' || view === 'edit') && (
              <div className="space-y-4 max-w-md border-t border-border pt-4 mt-4">
                <h3 className="text-sm font-semibold">Permissions & Access</h3>
                
                <div className="space-y-1">
                  <label className="text-sm font-medium">Assign Role</label>
                  <select 
                    className="w-full px-3 py-2 border rounded-md bg-background text-foreground"
                    value={roleId}
                    onChange={e => setRoleId(e.target.value)}
                  >
                    <option value="">-- No Role (Limited Access) --</option>
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center pt-2">
                  <input 
                    type="checkbox" 
                    id="isActive"
                    checked={isActive}
                    onChange={e => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded text-primary focus:ring-primary cursor-pointer"
                  />
                  <label htmlFor="isActive" className="ml-2 text-sm font-medium cursor-pointer">
                    Account is Active
                  </label>
                </div>
                <p className="text-xs text-muted-foreground pl-6">
                  Inactive users will not be able to log into the system.
                </p>
              </div>
            )}

          </div>
          <div className="bg-muted/30 px-6 py-4 border-t border-border flex justify-end space-x-3">
            <button 
              onClick={() => setView('list')}
              className="px-4 py-2 border border-border rounded-lg text-foreground hover:bg-muted transition-colors font-medium"
            >
              Cancel
            </button>
            <button 
              onClick={saveUser}
              className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
            >
              <Save className="h-4 w-4 mr-2" />
              Save Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
