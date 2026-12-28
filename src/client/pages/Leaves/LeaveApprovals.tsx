import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { ActionModal } from '@/components/ui/ActionModal';
import LeaveRequestModal from './LeaveRequestModal';
import { addDays, differenceInCalendarDays, format, isSameDay, startOfToday } from 'date-fns';
import { SetLeaveBalanceModal } from './SetLeaveBalanceModal';
import { Button, Chip, Choices, EmptyState, Field, IconAction, LoadingState, PageHeader, Panel, Person, Progress, SearchBox, Split, Table, inputClass, plain } from '@/components/ui';

const asDay = (value: string) => new Date(`${String(value).slice(0, 10)}T00:00:00`);
const days = (n: any) => `${Number(n)} ${Number(n) === 1 ? 'day' : 'days'}`;
const dates = (l: any) => {
  const [a, b] = [asDay(l.startDate), asDay(l.endDate)];
  if (isSameDay(a, b)) return format(a, 'd MMM yyyy');
  return `${format(a, a.getMonth() === b.getMonth() ? 'd' : 'd MMM')} to ${format(b, 'd MMM yyyy')}`;
};

export default function LeaveApprovals() {
  const [activeTab, setActiveTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'BALANCES'>('PENDING');
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [editLeave, setEditLeave] = useState<any>(null);
  const [selectedBalanceEmployee, setSelectedBalanceEmployee] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [windowStart, setWindowStart] = useState(startOfToday());
  
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    id: string;
    status: string;
    title: string;
    message: string;
  }>({ isOpen: false, id: '', status: '', title: '', message: '' });

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['leaves', activeTab, searchTerm],
    queryFn: async () => {
      if (activeTab === 'BALANCES') {
        const res = await api.get('/leaves/balances');
        return res.data.data;
      } else {
        const res = await api.get('/leaves', {
          params: {
            status: activeTab,
            search: searchTerm || undefined,
            limit: 50
          }
        });
        return res.data.leaves;
      }
    }
  });

  const monthOptions = Array.from({ length: 12 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return format(d, 'yyyy-MM');
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, comment }: { id: string, status: string, comment?: string }) => {
      const res = await api.put(`/leaves/${id}/status`, { status, comment });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update status');
    }
  });

  const deleteLeaveMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/leaves/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      queryClient.invalidateQueries({ queryKey: ['payroll'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete leave request');
    }
  });

  const handleAction = (id: string, status: string) => {
    if (status === 'REJECTED' || status === 'PENDING') {
      setModalState({
        isOpen: true,
        id,
        status,
        title: status === 'REJECTED' ? 'Decline this leave?' : 'Ask for more details',
        message: status === 'REJECTED' ? 'Tell the person why.' : 'What do you want to know?'
      });
    } else {
      updateStatusMutation.mutate({ id, status, comment: '' });
    }
  };

  const handleModalConfirm = (reason?: string) => {
    updateStatusMutation.mutate({ id: modalState.id, status: modalState.status, comment: reason });
    setModalState(prev => ({ ...prev, isOpen: false }));
  };

  const filteredData = (data || []).filter((row: any) => {
    let matchesSearch = false;
    let matchesMonth = true;

    if (activeTab === 'BALANCES') {
      matchesSearch = row.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.empCode?.toLowerCase().includes(searchTerm.toLowerCase());
    } else {
      matchesSearch = row.employee?.firstName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.employee?.lastName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      row.employee?.empCode.toLowerCase().includes(searchTerm.toLowerCase());
      matchesMonth = selectedMonth === 'ALL' || format(new Date(row.startDate), 'yyyy-MM') === selectedMonth;
    }

    return matchesSearch && matchesMonth;
  });

  const { data: everyLeave = [] } = useQuery({
    queryKey: ['leaves', 'timeline'],
    queryFn: async () => (await api.get('/leaves', { params: { limit: 200 } })).data.leaves as any[],
  });
  const { data: balances = [] } = useQuery({
    queryKey: ['leaves', 'BALANCES', ''],
    queryFn: async () => (await api.get('/leaves/balances')).data.data as any[],
  });

  const windowDays = Array.from({ length: 14 }, (_, i) => addDays(windowStart, i));
  const away = Object.values(
    everyLeave
      .filter((l) => l.employee && ['APPROVED', 'PENDING'].includes(l.status) && asDay(l.startDate) <= windowDays[13] && asDay(l.endDate) >= windowStart)
      .reduce((map: Record<string, { person: any; leaves: any[] }>, l) => {
        (map[l.employeeId] ||= { person: l.employee, leaves: [] }).leaves.push(l);
        return map;
      }, {})
  );


  return (
    <div className="space-y-6">
      <PageHeader
        title="Who is away, and when"
        description={`${format(windowStart, 'd MMMM')} to ${format(windowDays[13], 'd MMMM')}. Dark bars are approved, yellow bars wait for an answer.`}
        actions={<Button onClick={() => setIsApplyModalOpen(true)}><Plus className="h-[1.125rem] w-[1.125rem]" />Book leave</Button>}
      />

      <Panel
        title="Two weeks"
        actions={
          <>
            {!isSameDay(windowStart, startOfToday()) && <Button variant="ghost" onClick={() => setWindowStart(startOfToday())}>Today</Button>}
            <IconAction label="Two weeks before" onClick={() => setWindowStart(addDays(windowStart, -14))}><ChevronLeft /></IconAction>
            <IconAction label="Two weeks after" onClick={() => setWindowStart(addDays(windowStart, 14))}><ChevronRight /></IconAction>
          </>
        }
      >
        {away.length === 0 ? <p className="py-4 text-muted-foreground">Nobody is away in these two weeks.</p> : (
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div aria-hidden="true" className="ml-[12.25rem] grid grid-cols-[repeat(14,minmax(0,1fr))] pb-2 text-center text-xs text-muted-foreground">
                {windowDays.map((d) => <span key={d.toISOString()} className={cn(d.getDay() === 5 || d.getDay() === 6 ? 'opacity-60' : '', isSameDay(d, new Date()) && 'font-medium text-foreground')}>{format(d, 'd')}</span>)}
              </div>
              <ul>
                {away.map(({ person, leaves }) => (
                  <li key={person.empCode} className="flex items-center gap-4 border-b border-border py-2 last:border-b-0">
                    <div className="w-[11.25rem] shrink-0"><Person name={`${person.firstName} ${person.lastName}`} detail={person.department} /></div>
                    <div className="relative grid h-10 flex-1 grid-cols-[repeat(14,minmax(0,1fr))] rounded-lg bg-muted">
                      {windowDays.map((_, i) => <span key={i} aria-hidden="true" className={cn('row-start-1', i > 0 && 'border-l border-border')} style={{ gridColumn: i + 1 }} />)}
                      {leaves.map((l: any) => {
                        const from = Math.max(0, differenceInCalendarDays(asDay(l.startDate), windowStart));
                        const to = Math.min(13, differenceInCalendarDays(asDay(l.endDate), windowStart));
                        const text = `${plain(l.leaveType)}, ${days(l.daysRequested)}`;
                        return (
                          <span
                            key={l.id}
                            title={`${text}, ${dates(l)}${l.status === 'PENDING' ? ', waits for an answer' : ''}`}
                            className={cn('z-[1] row-start-1 my-1 flex min-w-0 items-center overflow-hidden rounded-md px-2 text-xs font-medium', l.status === 'PENDING' ? 'bg-ochre-300 text-[#2B1D00]' : 'bg-primary text-primary-foreground')}
                            style={{ gridColumn: `${from + 1} / ${to + 2}` }}
                          >
                            <span className="truncate">{to - from >= 2 ? text : days(l.daysRequested).replace(/ days?/, '')}</span>
                          </span>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Panel>

      <div className="flex flex-wrap items-end gap-3">
        <Choices
          label="Show"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: 'PENDING', label: 'Waiting' },
            { value: 'APPROVED', label: 'Approved' },
            { value: 'REJECTED', label: 'Declined' },
            { value: 'BALANCES', label: 'Leave left' },
          ]}
        />
        <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Name or employee code" className="max-w-[320px]" />
        {activeTab !== 'BALANCES' && (
          <Field label="Month" className="w-44">
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={inputClass}>
              <option value="ALL">All months</option>
              {monthOptions.map((m) => <option key={m} value={m}>{format(new Date(`${m}-01T00:00:00`), 'MMMM yyyy')}</option>)}
            </select>
          </Field>
        )}
      </div>

      {activeTab === 'BALANCES' ? (
        isLoading ? <LoadingState /> : (
          <section className="rounded-2xl bg-card p-3 sm:p-4">
            <Table minWidth={860} head={['Person', 'Joined', 'Earned', 'Used', 'Left', 'Next leave', '']} empty={<EmptyState title="Nobody matches" />}>
              {filteredData.map((row: any) => (
                <tr key={row.id}>
                  <td><Person name={`${row.firstName} ${row.lastName}`} detail={`${row.empCode}, ${row.department}`} /></td>
                  <td>{format(new Date(row.joinDate), 'd MMM yyyy')}</td>
                  <td>{days(row.totalEntitledLeaves)}</td>
                  <td>{days(row.usedLeaves)}{Number(row.totalApprovedLeaves) > Number(row.usedLeaves) && <span className="block text-xs text-muted-foreground">{days(row.totalApprovedLeaves)} approved</span>}</td>
                  <td><span className="font-medium">{days(row.balanceLeaves)}</span><span className="block text-xs text-muted-foreground">{row.isManual ? `Set by hand to ${row.customLeaveBalance}` : 'Grows by itself'}</span></td>
                  <td>{row.daysToNextLeave !== null ? <>{format(new Date(row.nextLeaveDay), 'd MMM')}<span className="block text-xs text-muted-foreground">in {days(row.daysToNextLeave)}</span></> : <span className="text-muted-foreground">None booked</span>}</td>
                  <td className="text-right"><Button variant="outline" onClick={() => setSelectedBalanceEmployee(row)}>Set balance</Button></td>
                </tr>
              ))}
            </Table>
          </section>
        )
      ) : (
        <Split
          aside={
            <Panel title="Leave left" actions={<Button variant="ghost" onClick={() => setActiveTab('BALANCES')}>See all</Button>}>
              <div className="space-y-4">
                {balances.slice(0, 6).map((b: any) => (
                  <div key={b.id}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate">{b.firstName} {b.lastName}</span><span className="shrink-0 font-medium">{days(b.balanceLeaves)}</span></div>
                    <Progress label={`${b.firstName} leave left`} value={(Number(b.balanceLeaves) / Math.max(1, Number(b.totalEntitledLeaves))) * 100} />
                  </div>
                ))}
              </div>
            </Panel>
          }
        >
          {isLoading ? <LoadingState /> : (
            <Panel title={activeTab === 'PENDING' ? 'Waiting for you' : activeTab === 'APPROVED' ? 'Approved' : 'Declined'}>
              <Table
                minWidth={560}
                head={['Person', 'Leave', '']}
                empty={<EmptyState title={activeTab === 'PENDING' ? 'Nothing waits for you' : 'Nothing here'}>{selectedMonth === 'ALL' ? undefined : 'Choose All months to see the rest.'}</EmptyState>}
              >
                {filteredData.map((row: any) => (
                  <tr key={row.id}>
                    <td><Person name={`${row.employee?.firstName} ${row.employee?.lastName}`} detail={`${row.employee?.empCode}, ${row.employee?.department}`} /></td>
                    <td>
                      <div className="whitespace-nowrap font-medium">{plain(row.leaveType)}, {days(row.daysRequested)}</div>
                      <div className="whitespace-nowrap text-xs">{dates(row)}</div>
                      {row.reason && <div className="max-w-[220px] text-xs text-muted-foreground">{row.reason}</div>}
                      {row.attachmentUrl && <a href={row.attachmentUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"><FileText className="h-3.5 w-3.5" />Certificate</a>}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      {activeTab === 'PENDING' ? (
                        <>
                          <Button variant="outline" disabled={updateStatusMutation.isPending} onClick={() => handleAction(row.id, 'APPROVED')}>Approve</Button>
                          <Button variant="ghost" disabled={updateStatusMutation.isPending} onClick={() => handleAction(row.id, 'REJECTED')}>Decline</Button>
                          <IconAction label="Edit" onClick={() => { setEditLeave(row); setIsApplyModalOpen(true); }}><Pencil /></IconAction>
                        </>
                      ) : <Chip tone={activeTab === 'APPROVED' ? 'ok' : 'bad'} className="mr-1">{activeTab === 'APPROVED' ? 'Approved' : 'Declined'}</Chip>}
                      <IconAction label="Delete" danger onClick={() => { if (confirm('Delete this leave request? This cannot be undone.')) deleteLeaveMutation.mutate(row.id); }}><Trash2 /></IconAction>
                    </td>
                  </tr>
                ))}
              </Table>
            </Panel>
          )}
        </Split>
      )}

      <LeaveRequestModal
        isOpen={isApplyModalOpen}
        onClose={() => { setIsApplyModalOpen(false); setEditLeave(null); }}
        onSuccess={() => { queryClient.invalidateQueries({ queryKey: ['leaves'] }); queryClient.invalidateQueries({ queryKey: ['payroll'] }); if (activeTab !== 'PENDING' && activeTab !== 'BALANCES') setActiveTab('PENDING'); setEditLeave(null); }}
        initialData={editLeave}
        dailyWage={200}
      />

      <ActionModal
        isOpen={modalState.isOpen}
        onClose={() => setModalState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleModalConfirm}
        title={modalState.title}
        message={modalState.message}
        type="prompt"
        confirmText={modalState.status === 'REJECTED' ? 'Decline' : 'Send'}
        isDanger={modalState.status === 'REJECTED'}
      />

      <SetLeaveBalanceModal
        isOpen={!!selectedBalanceEmployee}
        onClose={() => setSelectedBalanceEmployee(null)}
        employee={selectedBalanceEmployee}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['leaves'] });
        }}
      />
    </div>
  );
}
