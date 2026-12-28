import React, { useState, useEffect } from 'react';
import { Banknote, CalendarDays, ChevronRight, Clock, CreditCard, FileText, Folder, Receipt, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Sadu } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

interface CorporateMobileActionHubProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenIdCard: () => void;
}

export const CorporateMobileActionHub: React.FC<CorporateMobileActionHubProps> = ({
  isOpen,
  onClose,
  onOpenIdCard
}) => {
  const { user, hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const [qatarTime, setQatarTime] = useState('');
  const [punchMessage, setPunchMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const updateTime = () =>
      setQatarTime(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Qatar' }));
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  // Fetch today's punch status
  const { data: punchData } = useQuery({
    queryKey: ['today-attendance-punch'],
    queryFn: async () => {
      try {
        const res = await api.get('/ess/attendance/today');
        return res.data.data;
      } catch {
        return null;
      }
    },
    enabled: isOpen
  });

  // Punch mutation
  const punchMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/ess/attendance/punch', {});
      return res.data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['today-attendance-punch'] });
      queryClient.invalidateQueries({ queryKey: ['ess-dashboard'] });
      setPunchMessage(data.message || 'Your punch is saved.');
      setTimeout(() => setPunchMessage(null), 4000);
    },
    onError: (err: any) => {
      setPunchMessage(err.response?.data?.message || 'Your punch was not saved. Please try again.');
      setTimeout(() => setPunchMessage(null), 4000);
    }
  });

  if (!isOpen) return null;

  const isClockedIn = punchData?.status === 'CLOCKED_IN';
  const isClockedOut = punchData?.status === 'CLOCKED_OUT';
  const checkInTime = punchData?.record?.checkIn
    ? new Date(punchData.record.checkIn).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Qatar' })
    : null;

  // People with their own record go to their own pages. Others go to the company pages.
  const mine = !!user?.employee;
  const links = [
    { name: mine ? 'Ask for leave' : 'Leave', to: mine ? '/ess/leaves' : '/leaves', icon: CalendarDays, show: mine || hasPermission('leaves') },
    { name: mine ? 'My payslips' : 'Payroll', to: mine ? '/ess/payslips' : '/payroll', icon: Banknote, show: mine || hasPermission('payroll') },
    { name: 'Claim money', to: '/expenses', icon: Receipt, show: hasPermission('expenses') },
    { name: 'Ask for a letter', to: '/letters', icon: FileText, show: true },
    { name: 'Company papers', to: '/documents', icon: Folder, show: hasPermission('documents') },
    { name: 'Everyone', to: '/employees', icon: Users, show: hasPermission('employees') }
  ].filter((l) => l.show);
  const row = 'flex min-h-[3.5rem] w-full items-center gap-3.5 rounded-xl px-3 text-left font-medium hover:bg-muted';

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-sidebar/60" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Quick actions" onClick={(e) => e.stopPropagation()} className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-2xl bg-card text-card-foreground">
        <div className="overflow-hidden bg-sidebar text-white">
          <div className="flex items-start justify-between gap-3 px-5 pt-4">
            <div>
              <p className="text-sm">{isClockedIn ? `You came in at ${checkInTime}` : isClockedOut ? 'You punched out for today' : 'You have not come in yet'}</p>
              <p className="text-4xl font-medium tabular-nums">{qatarTime}</p>
              <p className="text-sm text-sidebar-text">Time in Qatar</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-sidebar-tile">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="px-5 pb-5 pt-4">
            {punchData?.qrOnly ? (
              <p className="rounded-xl bg-sidebar-tile px-4 py-3.5 text-sm">To mark attendance, scan the QR code at your work place with the phone app.</p>
            ) : <button
              type="button"
              onClick={() => punchMutation.mutate()}
              disabled={punchMutation.isPending}
              className="flex min-h-[3.5rem] w-full items-center justify-center gap-2.5 rounded-xl bg-white text-lg font-medium text-[#0B3B3F] disabled:opacity-60"
            >
              <Clock className="h-5 w-5" />
              {punchMutation.isPending ? 'Saving…' : isClockedIn ? 'Punch out' : isClockedOut ? 'Punch out again' : 'Punch in'}
            </button>}
            {punchMessage && <p role="status" className="mt-3 text-sm">{punchMessage}</p>}
          </div>
          <Sadu height={10} />
        </div>

        <nav aria-label="Quick actions" className="safe-bottom overflow-y-auto p-3">
          <button type="button" className={row} onClick={() => { onClose(); onOpenIdCard(); }}>
            <CreditCard className="h-5 w-5 text-primary" />
            <span className="flex-1">My ID card</span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </button>
          {links.map((link) => (
            <Link key={link.to} to={link.to} onClick={onClose} className={row}>
              <link.icon className="h-5 w-5 text-primary" />
              <span className="flex-1">{link.name}</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
};
