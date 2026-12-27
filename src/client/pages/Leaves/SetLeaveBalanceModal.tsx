import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { format } from 'date-fns';
import { Button, Choices, Dialog, Field, Figures, inputClass } from '@/components/ui';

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
    <Dialog
      onClose={onClose}
      title={`Leave left for ${employee.firstName}`}
      description={`${employee.firstName} ${employee.lastName}, ${employee.empCode}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => saveMutation.mutate()} isLoading={saveMutation.isPending} disabled={mode === 'MANUAL' && (!leaveBalance || isNaN(Number(leaveBalance)))}>Save balance</Button>
        </>
      }
    >
      <div className="space-y-5">
        <Figures className="bg-muted" items={[
          { value: employee.balanceLeaves !== undefined ? `${employee.balanceLeaves}` : '-', label: 'days left now' },
          { value: employee.usedLeaves !== undefined ? `${employee.usedLeaves}` : '-', label: 'days used' },
        ]} />
        <Choices label="How to count" value={mode} onChange={setMode} options={[{ value: 'AUTO', label: 'Grows by itself' }, { value: 'MANUAL', label: 'Set by hand' }]} />
        <p className="text-sm text-muted-foreground">
          {mode === 'MANUAL'
            ? 'Use this for an opening balance, days carried over from last year, or a special contract.'
            : `Days are added every month from the joining date${employee.joinDate ? ` (${format(new Date(employee.joinDate), 'd MMMM yyyy')})` : ''}, at ${Number(annualLeaveDays) || 30} days a year.`}
        </p>
        {mode === 'MANUAL' && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Days left"><input type="number" step="0.5" min="0" max="365" value={leaveBalance} onChange={(e) => setLeaveBalance(e.target.value)} placeholder="21" required className={inputClass} /></Field>
            <Field label="Correct on this date"><input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} className={inputClass} /></Field>
          </div>
        )}
        <Field label="Days a year" hint="Qatar labour law usually gives 21 or 28 days. Use what the contract says.">
          <input type="number" step="1" min="0" max="90" value={annualLeaveDays} onChange={(e) => setAnnualLeaveDays(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Note (optional)"><input type="text" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Carried over from 2025" className={inputClass} /></Field>
      </div>
    </Dialog>
  );
};
