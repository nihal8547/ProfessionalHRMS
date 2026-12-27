import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ExternalLink, FileText, Link2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { Avatar, Badge, Button, Choices, EmptyState, KeyValues, LoadingState, Note, PageHeader, SearchBox } from '@/components/ui';
import AddEditEmployeeModal from './AddEditEmployeeModal';

interface Employee {
  id: string;
  empCode: string;
  firstName: string;
  lastName: string;
  qidNumber: string;
  department?: string;
  designation?: string;
  status: string;
  profileImageUrl?: string;
  phone?: string;
  nationality?: string;
  joinDate?: string;
  basicSalary?: string | number;
  documents?: {
    docType: string;
    expiryDate: string;
  }[];
  liveStatus?: {
    code: string;
    label: string;
    tone: 'rose' | 'amber' | 'slate' | 'emerald' | 'sky' | 'purple';
    isQidExpired: boolean;
    isQidExpiring: boolean;
  };
}

export default function EmployeeList() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  // "Add a person" on the home page opens the form straight away
  useEffect(() => {
    if (searchParams.get('add')) {
      setIsAddModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/employees/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
    onError: () => alert('Failed to delete employee'),
  });

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['employees', searchTerm, page, statusFilter],
    queryFn: async () => {
      const params: any = { search: searchTerm, page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/employees', { params });
      return res.data;
    }
  });

  const employees = (response?.data as Employee[]) || [];
  const meta = response?.meta || { total: 0 };

  const selected = employees.find((e) => e.id === selectedId) || employees[0];
  const name = (e: Employee) => `${e.firstName || ''} ${e.lastName || ''}`.trim();
  const clean = (value?: string) => (value && value !== 'undefined' ? value : '');
  const signUpUrl = `${window.location.origin}/register-employee/${user?.companyId || 'default-company-id'}`;
  const pages = Math.max(1, Math.ceil(meta.total / 10));

  const statusOf = (row: Employee) => {
    const live = row.liveStatus;
    if (live?.isQidExpired) return <Badge tone="rose">QID has run out</Badge>;
    if (live?.isQidExpiring) return <Badge tone="amber">QID runs out soon</Badge>;
    return (
      <Badge tone={live?.tone || (row.status === 'ACTIVE' ? 'emerald' : 'slate')} dot={live?.code === 'ON_DUTY'}>
        {live?.label || row.status || 'Active'}
      </Badge>
    );
  };

  const askDelete = (row: Employee) => {
    if (confirm(`Delete ${name(row)}? This cannot be undone.`)) deleteMutation.mutate(row.id);
  };

  const openEdit = (row: Employee) => { setEditEmployee(row); setIsAddModalOpen(true); };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${meta.total} ${meta.total === 1 ? 'person' : 'people'}`}
        description="Search by name, code or QID number. Select a person to see the key facts."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(signUpUrl);
                setIsCopied(true);
                setTimeout(() => setIsCopied(false), 2000);
              }}
            >
              {isCopied ? <Check className="h-[1.125rem] w-[1.125rem]" /> : <Link2 className="h-[1.125rem] w-[1.125rem]" />}
              {isCopied ? 'Link copied' : 'Copy sign-up link'}
            </Button>
            <Button variant="outline" size="icon" title="Open the sign-up page" aria-label="Open the sign-up page" onClick={() => window.open(signUpUrl, '_blank')}>
              <ExternalLink className="h-[1.125rem] w-[1.125rem]" />
            </Button>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-[1.125rem] w-[1.125rem]" /> Add a person
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox value={searchTerm} onChange={(term) => { setSearchTerm(term); setPage(1); }} placeholder="Name, code or QID number" />
        <Choices
          label="Show"
          value={statusFilter}
          onChange={(value) => { setStatusFilter(value); setPage(1); }}
          options={[
            { value: '', label: 'All' },
            { value: 'ACTIVE', label: 'Working' },
            { value: 'ON_LEAVE', label: 'On leave' },
            { value: 'PROBATION', label: 'Trial' },
            { value: 'RESIGNED', label: 'Resigned' },
            { value: 'TERMINATED', label: 'Left' },
          ]}
        />
      </div>

      {isLoading ? <LoadingState /> : employees.length === 0 ? (
        <div className="rounded-2xl bg-card">
          <EmptyState title="No one found" action={<Button onClick={() => setIsAddModalOpen(true)}><Plus className="h-[1.125rem] w-[1.125rem]" /> Add a person</Button>}>
            Try another name, or clear the filter.
          </EmptyState>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
          <div className="overflow-hidden rounded-2xl bg-card p-2 sm:p-4">
            <table className="w-full text-left text-sm">
              <thead className="hidden text-xs text-muted-foreground md:table-header-group">
                <tr className="border-b border-border">
                  <th className="px-3 pb-2.5 font-medium">Person</th>
                  <th className="px-3 pb-2.5 font-medium">Department</th>
                  <th className="px-3 pb-2.5 font-medium">Right now</th>
                  <th className="pb-2.5"><span className="sr-only">Change</span></th>
                </tr>
              </thead>
              <tbody>
                {employees.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedId(row.id)}
                    className={cn('cursor-pointer border-b border-border last:border-b-0 hover:bg-muted/50', row.id === selected?.id && 'xl:bg-soft xl:hover:bg-soft')}
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={name(row) || row.empCode} src={row.profileImageUrl} />
                        <div className="min-w-0">
                          <Link to={`/employees/${row.id}`} className="font-medium text-foreground hover:underline">{name(row)}</Link>
                          <div className="text-xs text-muted-foreground">{[clean(row.designation), row.empCode].filter(Boolean).join(', ')}</div>
                          <div className="mt-1.5 md:hidden">{statusOf(row)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell">{clean(row.department) || 'General'}</td>
                    <td className="hidden px-3 py-3 md:table-cell">{statusOf(row)}</td>
                    <td className="w-px whitespace-nowrap py-3 pr-1 text-right">
                      <button type="button" onClick={(e) => { e.stopPropagation(); openEdit(row); }} title={`Edit ${name(row)}`} aria-label={`Edit ${name(row)}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-primary hover:bg-muted">
                        <Pencil className="h-[1.125rem] w-[1.125rem]" />
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); askDelete(row); }} title={`Delete ${name(row)}`} aria-label={`Delete ${name(row)}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-bad-foreground hover:bg-bad xl:hidden">
                        <Trash2 className="h-[1.125rem] w-[1.125rem]" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-4 text-sm text-muted-foreground">
              <span>Showing {(page - 1) * 10 + 1} to {Math.min(page * 10, meta.total)} of {meta.total}</span>
              {pages > 1 && (
                <span className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Back</Button>
                  <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
                </span>
              )}
            </div>
          </div>

          {selected && (
            <aside className="hidden rounded-2xl bg-card p-6 xl:sticky xl:top-0 xl:block">
              <div className="flex items-center gap-4">
                <Avatar name={name(selected)} src={selected.profileImageUrl} size={64} />
                <div className="min-w-0">
                  <h2 className="text-xl font-medium">{name(selected)}</h2>
                  <p className="text-xs text-muted-foreground">{[clean(selected.designation), selected.empCode].filter(Boolean).join(', ')}</p>
                </div>
              </div>
              {(selected.liveStatus?.isQidExpired || selected.liveStatus?.isQidExpiring) && (
                <div className="mt-4">
                  <Note tone={selected.liveStatus.isQidExpired ? 'bad' : 'wait'}>
                    {selected.liveStatus.isQidExpired ? 'The Qatar ID has run out.' : 'The Qatar ID runs out within 30 days.'}
                  </Note>
                </div>
              )}
              <KeyValues
                className="mt-4"
                items={[
                  ['QID', clean(selected.qidNumber) || '-'],
                  ['Phone', selected.phone || '-'],
                  ['Joined', selected.joinDate ? format(new Date(selected.joinDate), 'd MMM yyyy') : '-'],
                  ['Nationality', selected.nationality || '-'],
                  ['Basic salary', `${Number(selected.basicSalary || 0).toLocaleString()} QAR`],
                ]}
              />
              <div className="mt-4 flex flex-col gap-2.5">
                <Link to={`/employees/${selected.id}`} className="inline-flex min-h-[2.75rem] items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90">Open full record</Link>
                <Link to="/letters" className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-lg border border-input px-4 text-sm font-medium text-primary hover:bg-muted"><FileText className="h-[1.125rem] w-[1.125rem]" /> Write a letter</Link>
                <Button
                  variant="ghost"
                  className="text-bad-foreground"
                  onClick={() => askDelete(selected)}
                >
                  <Trash2 className="h-[1.125rem] w-[1.125rem]" /> Delete this person
                </Button>
              </div>
            </aside>
          )}
        </div>
      )}

      <AddEditEmployeeModal
        isOpen={isAddModalOpen}
        onClose={() => { setIsAddModalOpen(false); setEditEmployee(null); }}
        onSuccess={() => refetch()}
        employee={editEmployee}
      />
    </div>
  );
}
