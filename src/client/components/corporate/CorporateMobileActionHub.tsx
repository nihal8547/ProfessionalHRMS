import React, { useState, useEffect } from 'react';
import { 
  X, CreditCard, Clock, Calendar, Receipt, FileText, 
  Users, ShieldAlert, Sparkles, MapPin, ChevronRight, 
  CheckCircle2, AlertCircle, Building2, PhoneCall
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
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
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [qatarTime, setQatarTime] = useState('');
  const [punchMessage, setPunchMessage] = useState<string | null>(null);

  // Live Qatar Digital Clock (AST UTC+3)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setQatarTime(
        now.toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch today's punch status
  const { data: punchData, isLoading: isPunchLoading } = useQuery({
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
      setPunchMessage(data.message || 'Attendance logged successfully!');
      setTimeout(() => setPunchMessage(null), 4000);
    },
    onError: (err: any) => {
      setPunchMessage(err.response?.data?.message || 'Failed to record attendance punch.');
      setTimeout(() => setPunchMessage(null), 4000);
    }
  });

  if (!isOpen) return null;

  const isClockedIn = punchData?.status === 'CLOCKED_IN';
  const isClockedOut = punchData?.status === 'CLOCKED_OUT';
  const checkInTimeStr = punchData?.record?.checkIn 
    ? new Date(punchData.record.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      
      {/* Backdrop click to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Modern iOS Bottom Sheet */}
      <div className="w-full bg-card border-t border-border rounded-t-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in slide-in-from-bottom duration-300">
        
        {/* Handle Bar */}
        <div className="pt-3 pb-1 flex justify-center">
          <div className="w-12 h-1.5 rounded-full bg-muted-foreground/30" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border/60">
          <div>
            <div className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <span>Corporate Action Hub</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-mono font-medium">
                HQ Doha
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">Quick operations & mobile verified credentials</p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">

          {/* ============ QUICK MOBILE PUNCH BAR ============ */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-md relative overflow-hidden border border-slate-700/60">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-amber-400" /> Qatar Local Time (AST)
                </div>
                <div className="text-2xl font-black font-mono tracking-tight text-white mt-0.5">
                  {qatarTime || '12:00:00 PM'}
                </div>
                <div className="text-[11px] text-slate-300 mt-1 flex items-center gap-1.5">
                  {isClockedIn ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      Shift Active • In at {checkInTimeStr}
                    </span>
                  ) : isClockedOut ? (
                    <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                      <CheckCircle2 className="h-3 w-3" /> Shift Completed Today
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <span className="h-2 w-2 rounded-full bg-slate-500" />
                      Not Clocked In Today
                    </span>
                  )}
                </div>
              </div>

              {/* Punch In / Out Button */}
              <button
                onClick={() => punchMutation.mutate()}
                disabled={punchMutation.isPending}
                className={`px-4 py-3 rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95 flex items-center gap-2 ${
                  isClockedIn
                    ? 'bg-rose-500 hover:bg-rose-600 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>
                  {punchMutation.isPending
                    ? 'Recording...'
                    : isClockedIn
                    ? 'Clock Out'
                    : isClockedOut
                    ? 'Clock Out Again'
                    : 'Clock In Now'}
                </span>
              </button>
            </div>

            {/* Feedback message banner */}
            {punchMessage && (
              <div className="mt-3 p-2 rounded-lg bg-white/10 text-white text-[11px] font-medium flex items-center gap-1.5 border border-white/20">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>{punchMessage}</span>
              </div>
            )}
          </div>

          {/* ============ CORE CORPORATE CARDS ============ */}
          <div className="grid grid-cols-2 gap-2.5">
            
            {/* Digital Corporate ID Badge Card */}
            <button
              onClick={() => {
                onClose();
                onOpenIdCard();
              }}
              className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/50 text-left transition-all shadow-sm active:scale-[0.98] group flex flex-col justify-between h-28"
            >
              <div className="flex items-center justify-between w-full">
                <div className="h-9 w-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <CreditCard className="h-5 w-5" />
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-medium">
                  Active
                </span>
              </div>
              <div>
                <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                  Digital ID Badge
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  Flash corporate credential
                </div>
              </div>
            </button>

            {/* Apply for Leave */}
            <Link
              to="/leaves"
              onClick={onClose}
              className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/50 text-left transition-all shadow-sm active:scale-[0.98] group flex flex-col justify-between h-28"
            >
              <div className="flex items-center justify-between w-full">
                <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Calendar className="h-5 w-5" />
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div>
                <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                  Apply for Leave
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  Annual, Sick & Emergency
                </div>
              </div>
            </Link>

            {/* My Payslips */}
            <Link
              to="/payroll"
              onClick={onClose}
              className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/50 text-left transition-all shadow-sm active:scale-[0.98] group flex flex-col justify-between h-28"
            >
              <div className="flex items-center justify-between w-full">
                <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <FileText className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-mono text-muted-foreground">WPS</span>
              </div>
              <div>
                <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                  Salary & Payslips
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  Download WPS statement
                </div>
              </div>
            </Link>

            {/* Submit Expense Claim */}
            <Link
              to="/expenses"
              onClick={onClose}
              className="p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/50 text-left transition-all shadow-sm active:scale-[0.98] group flex flex-col justify-between h-28"
            >
              <div className="flex items-center justify-between w-full">
                <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Receipt className="h-5 w-5" />
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div>
                <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                  Expense Claim
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  Attach invoice & receipt
                </div>
              </div>
            </Link>

          </div>

          {/* ============ SECONDARY CORPORATE SHORTCUTS ============ */}
          <div className="bg-muted/30 rounded-2xl p-2 border border-border/60 divide-y divide-border/60">
            <Link
              to="/letters"
              onClick={onClose}
              className="flex items-center justify-between p-3 text-xs font-medium text-foreground hover:bg-card rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Building2 className="h-4 w-4 text-primary" />
                <span>Request NOC / Salary Certificate</span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            <Link
              to="/documents"
              onClick={onClose}
              className="flex items-center justify-between p-3 text-xs font-medium text-foreground hover:bg-card rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-primary" />
                <span>Company Documents & Handbooks</span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>

            <Link
              to="/employees"
              onClick={onClose}
              className="flex items-center justify-between p-3 text-xs font-medium text-foreground hover:bg-card rounded-xl transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-primary" />
                <span>Corporate Staff Directory</span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
};
