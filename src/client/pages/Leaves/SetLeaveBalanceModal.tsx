import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { X, CalendarDays, SlidersHorizontal, Calculator, CheckCircle2, History } from 'lucide-react';
import { format } from 'date-fns';

interface SetLeaveBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    empCode: string;
    department?: string;
    joinDate?: string | Date;
    isManual?: boolean;
    customLeaveBalance?: number | null;
    annualLeaveDays?: number;
    leaveBalanceAsOf?: string | Date | null;
    leaveBalanceRemarks?: string | null;
    balanceLeaves?: number;
    totalEntitledLeaves?: number;
    usedLeaves?: number;
  } | null;
  onSuccess?: () => void;
}

export const SetLeaveBalanceModal: React.FC<SetLeaveBalanceModalProps> = ({
  isOpen,
  onClose,
  employee,
  onSuccess
}) => {
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<'MANUAL' | 'AUTO'>('MANUAL');
  const [leaveBalance, setLeaveBalance] = useState<string>('');
  const [annualLeaveDays, setAnnualLeaveDays] = useState<string>('30');
  const [asOfDate, setAsOfDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [remarks, setRemarks] = useState<string>('');

  useEffect(() => {
    if (employee) {
      if (employee.isManual || (employee.customLeaveBalance !== null && employee.customLeaveBalance !== undefined)) {
        setMode('MANUAL');
        setLeaveBalance(employee.customLeaveBalance !== null && employee.customLeaveBalance !== undefined 
          ? String(employee.customLeaveBalance) 
          : employee.balanceLeaves !== undefined ? String(employee.balanceLeaves) : '30');
      } else {
        setMode('AUTO');
        setLeaveBalance(employee.balanceLeaves !== undefined ? String(employee.balanceLeaves) : '30');
      }

      setAnnualLeaveDays(employee.annualLeaveDays ? String(employee.annualLeaveDays) : '30');

      if (employee.leaveBalanceAsOf) {
        try {
          setAsOfDate(format(new Date(employee.leaveBalanceAsOf), 'yyyy-MM-dd'));
        } catch {
          setAsOfDate(format(new Date(), 'yyyy-MM-dd'));
        }
      } else {
        setAsOfDate(format(new Date(), 'yyyy-MM-dd'));
      }

      setRemarks(employee.leaveBalanceRemarks || '');
    }
  }, [employee]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!employee?.id) return;
      const payload: any = {
        isAuto: mode === 'AUTO',
        annualLeaveDays: Number(annualLeaveDays) || 30,
        remarks: remarks.trim()
      };

      if (mode === 'MANUAL') {
        payload.leaveBalance = Number(leaveBalance) || 0;
        payload.asOfDate = asOfDate;
      } else {
        payload.leaveBalance = null;
        payload.asOfDate = null;
      }

      const res = await api.put(`/leaves/balances/${employee.id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: mode === 'MANUAL' 
          ? `Leave balance manually set to ${leaveBalance} days.` 
          : 'Leave balance reset to automatic tenure calculation.',
        variant: 'default'
      });
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      queryClient.invalidateQueries({ queryKey: ['leave-balances'] });
      queryClient.invalidateQueries({ queryKey: ['employee'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (err: any) => {
      toast({
        title: 'Failed to update leave balance',
        description: err.response?.data?.message || err.message || 'An error occurred',
        variant: 'destructive'
      });
    }
  });

  if (!isOpen || !employee) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative bg-card text-card-foreground border border-border rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border bg-muted/20">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Manual Leave Balance Setting</h2>
              <p className="text-xs text-muted-foreground">
                {employee.firstName} {employee.lastName} ({employee.empCode}) &bull; {employee.department || 'General'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current State Badges */}
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-3 gap-3 p-3.5 bg-muted/30 rounded-xl border border-border/60 text-center">
            <div>
              <div className="text-xs text-muted-foreground">Current Balance</div>
              <div className="text-xl font-bold text-emerald-600 mt-0.5">
                {employee.balanceLeaves !== undefined ? `${employee.balanceLeaves} d` : '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Used Leaves</div>
              <div className="text-xl font-bold text-rose-500 mt-0.5">
                {employee.usedLeaves !== undefined ? `${employee.usedLeaves} d` : '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Mode</div>
              <div className="mt-1">
                {employee.isManual ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                    Manual
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-600 border border-blue-500/30">
                    Auto (Tenure)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
              Balance Calculation Mode
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-muted/60 rounded-xl border border-border">
              <button
                type="button"
                onClick={() => setMode('MANUAL')}
                className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  mode === 'MANUAL'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Manual Fixed Balance</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('AUTO')}
                className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  mode === 'AUTO'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Calculator className="h-4 w-4" />
                <span>Auto (Qatar Law)</span>
              </button>
            </div>
          </div>

          {/* Form Fields for MANUAL mode */}
          {mode === 'MANUAL' ? (
            <div className="space-y-4 pt-1 animate-in fade-in duration-150">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-300">
                <span className="font-semibold">Manual Balance Setting:</span> You can directly set the employee's current available annual leave days (e.g. for opening balance, carry forward, or custom contract adjustment).
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  Available Leave Balance (Days) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="365"
                    value={leaveBalance}
                    onChange={(e) => setLeaveBalance(e.target.value)}
                    placeholder="e.g. 21.0 or 15.5"
                    className="w-full pl-3 pr-16 py-2.5 bg-background border border-border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                    Days
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1.5">
                    Effective As Of Date
                  </label>
                  <input
                    type="date"
                    value={asOfDate}
                    onChange={(e) => setAsOfDate(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1.5">
                    Annual Entitlement (Days/Yr)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="90"
                    value={annualLeaveDays}
                    onChange={(e) => setAnnualLeaveDays(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  Reason / Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Opening balance upon onboarding, Carryover from 2025"
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4 pt-1 animate-in fade-in duration-150">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-800 dark:text-blue-300">
                <span className="font-semibold">Automatic Law Calculation:</span> Leaves will accrue automatically based on joining date ({employee.joinDate ? format(new Date(employee.joinDate), 'dd MMM yyyy') : 'N/A'}) at the rate of {Number(annualLeaveDays) || 30} days/year (2.5 days/month).
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  Annual Entitlement Rate (Days/Year)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="90"
                  value={annualLeaveDays}
                  onChange={(e) => setAnnualLeaveDays(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="text-[11px] text-muted-foreground mt-1 block">
                  Standard Qatar Labor Law is 30 days per year (or 21 days for some contracts).
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  Remarks / Note
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Reset to automatic company accrual"
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end space-x-3 p-4 border-t border-border bg-muted/20">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-border hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || (mode === 'MANUAL' && (!leaveBalance || isNaN(Number(leaveBalance))))}
            className="flex items-center space-x-2 px-5 py-2 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md disabled:opacity-50"
          >
            {saveMutation.isPending ? (
              <span>Saving...</span>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Save Leave Balance</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

