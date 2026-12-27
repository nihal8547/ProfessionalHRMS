import { useState, useEffect } from 'react';
import { KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { Button, CheckRow, Chip, Choices, Dialog, EmptyState, Field, IconAction, LoadingState, PageHeader, Panel, Person, SearchBox, Table, inputClass } from '@/components/ui';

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

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'ON' | 'OFF'>('ALL');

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
      toast({ title: 'The users did not load', type: 'error' });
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
    if (!window.confirm(`Delete the login of ${user.email}? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${user.id}`);
      toast({ title: 'User deleted', type: 'success' });
      await fetchUsers();
    } catch (error: any) {
      toast({ title: 'The user was not deleted', description: error.response?.data?.error, type: 'error' });
    }
  };

  const saveUser = async () => {
    try {
      if (view === 'create') {
        if (!email || !password) return toast({ title: 'Write an email and a password', type: 'error' });
        await api.post('/users', { email, password, roleId: roleId || null, isActive });
        toast({ title: 'User added', type: 'success' });
      } else if (view === 'edit' && selectedUser) {
        await api.put(`/users/${selectedUser.id}`, { roleId: roleId || null, isActive });
        toast({ title: 'User saved', type: 'success' });
      } else if (view === 'reset-password' && selectedUser) {
        if (!password) return toast({ title: 'Write the new password', type: 'error' });
        await api.put(`/users/${selectedUser.id}/reset-password`, { password });
        toast({ title: 'Password changed', type: 'success' });
      }

      await fetchUsers();
      setView('list');
    } catch (error: any) {
      console.error('Failed to save user:', error);
      toast({ title: 'Not saved', description: error.response?.data?.error, type: 'error' });
    }
  };

  const nameOf = (user: User) => (user.employee ? `${user.employee.firstName} ${user.employee.lastName}` : user.email);
  const shown = users.filter((u) => (filter === 'ALL' || u.isActive === (filter === 'ON')) && `${nameOf(u)} ${u.email}`.toLowerCase().includes(search.trim().toLowerCase()));
  const on = users.filter((u) => u.isActive).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isLoading ? 'Users' : `${on} ${on === 1 ? 'person' : 'people'} can sign in`}
        description="Users are people with a login. Turn one off and that person cannot sign in."
        actions={<Button onClick={handleCreateClick}><Plus className="mr-2 h-4 w-4" />Add a user</Button>}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox value={search} onChange={setSearch} placeholder="Name or email" className="w-full sm:w-80" />
        <Choices label="Show" value={filter} onChange={setFilter} options={[{ value: 'ALL', label: `All ${users.length}` }, { value: 'ON', label: `On ${on}` }, { value: 'OFF', label: `Off ${users.length - on}` }]} />
      </div>
      {isLoading ? <LoadingState /> : (
        <Panel>
          <Table head={['Person', 'Role', 'Can sign in', '']} minWidth={700} empty={<EmptyState title="No users here" />}>
            {shown.map((user) => (
              <tr key={user.id}>
                <td><Person name={nameOf(user)} detail={user.employee ? user.email : undefined} size={36} /></td>
                <td>{user.role?.name || <span className="text-muted-foreground">No role</span>}</td>
                <td><Chip tone={user.isActive ? 'ok' : 'bad'}>{user.isActive ? 'Yes' : 'Turned off'}</Chip></td>
                <td>
                  <span className="flex justify-end gap-1">
                    <Button size="sm" variant="outline" onClick={() => handleResetPasswordClick(user)}><KeyRound className="mr-1.5 h-4 w-4" />New password</Button>
                    <IconAction label="Change role" onClick={() => handleEditClick(user)}><Pencil /></IconAction>
                    <IconAction danger label="Delete user" onClick={() => handleDeleteUser(user)}><Trash2 /></IconAction>
                  </span>
                </td>
              </tr>
            ))}
          </Table>
        </Panel>
      )}

      <Dialog
        open={view !== 'list'}
        onClose={() => setView('list')}
        title={view === 'create' ? 'Add a user' : view === 'edit' ? 'Change what they can do' : 'Set a new password'}
        description={view === 'create' ? undefined : selectedUser?.email}
        footer={<><Button variant="outline" onClick={() => setView('list')}>Cancel</Button><Button onClick={saveUser}>{view === 'create' ? 'Add user' : 'Save'}</Button></>}
      >
        <div className="space-y-5">
          {view === 'create' && <Field label="Email"><input type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" /></Field>}
          {view !== 'edit' && <Field label={view === 'create' ? 'Password' : 'New password'} hint="Tell it to the person yourself. It is not sent by email."><input type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
          {view !== 'reset-password' && (
            <>
              <Field label="Role">
                <select className={inputClass} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
                  <option value="">No role, own details only</option>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                </select>
              </Field>
              <CheckRow label="Can sign in" hint="Turn this off to lock the person out without deleting anything." checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            </>
          )}
        </div>
      </Dialog>
    </div>
  );
}
