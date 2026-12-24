import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, Banknote } from 'lucide-react';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';

const loanSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  type: z.enum(['Personal Loan', 'Salary Advance', 'Emergency Loan']),
  totalAmount: z.coerce.number().min(100, 'Amount must be at least 100'),
  installments: z.coerce.number().min(1, 'At least 1 installment'),
  reason: z.string().min(5, 'Reason is required')
});

type LoanFormValues = z.infer<typeof loanSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export default function IssueLoanModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: employees = [], isLoading: isLoadingEmployees } = useQuery({
    queryKey: ['employees-list'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data;
    },
    enabled: isOpen
  });

  const { register, handleSubmit, control, formState: { errors }, watch, reset } = useForm<LoanFormValues>({
    resolver: zodResolver(loanSchema),
    defaultValues: {
      type: 'Personal Loan',
      installments: 1
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({
        employeeId: initialData.employeeId || initialData.employee?.id || '',
        type: initialData.type || 'Personal Loan',
        totalAmount: Number(initialData.totalAmount) || 0,
        installments: Number(initialData.installments) || 1,
        reason: initialData.reason || '',
      });
    } else {
      reset({ employeeId: '', type: 'Personal Loan', installments: 1, totalAmount: 0, reason: '' });
    }
  }, [initialData, isOpen, reset]);

  const totalAmount = watch('totalAmount');
  const installments = watch('installments');
  const monthlyDeduction = totalAmount && installments ? (totalAmount / installments).toFixed(2) : 0;

  const onSubmit = async (data: LoanFormValues) => {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
        await api.put(`/loans/${initialData.id}`, data);
        toast({ title: 'Success', description: 'Loan details updated successfully', type: 'success' });
      } else {
        await api.post('/loans/issue', data);
        toast({ title: 'Success', description: 'Loan issued successfully', type: 'success' });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save loan', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save loan request.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-border shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[85vh] overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border shrink-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center">
            <Banknote className="h-5 w-5 mr-2 text-primary" />
            {initialData ? 'Edit Loan' : 'Issue New Loan'}
          </h2>
          <button onClick={onClose} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="loan-form" onSubmit={handleSubmit(onSubmit)} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-6">
          <div className="space-y-1">
            <label className="text-sm font-medium">Employee</label>
            <SearchableSelect
              name="employeeId"
              control={control}
              options={employees.map((emp: any) => ({ 
                value: emp.id, 
                label: `${emp.firstName} ${emp.lastName} (${emp.empCode})` 
              }))}
              placeholder="Search employee..."
              isLoading={isLoadingEmployees}
            />
            {errors.employeeId && <p className="text-xs text-destructive">{errors.employeeId.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Loan Type</label>
            <select {...register('type')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary">
              <option value="Personal Loan">Personal Loan</option>
              <option value="Salary Advance">Salary Advance</option>
              <option value="Emergency Loan">Emergency Loan</option>
            </select>
            {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Total Amount (QAR)</label>
              <input type="number" {...register('totalAmount')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background" placeholder="e.g. 5000" />
              {errors.totalAmount && <p className="text-xs text-destructive">{errors.totalAmount.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Number of Installments</label>
              <input type="number" {...register('installments')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background" min="1" max="60" />
              {errors.installments && <p className="text-xs text-destructive">{errors.installments.message}</p>}
            </div>
          </div>

          {totalAmount > 0 && installments > 0 && (
            <div className="p-3 bg-muted/50 rounded-lg border border-border text-sm flex justify-between items-center">
              <span className="text-muted-foreground font-medium">Estimated Monthly Deduction:</span>
              <span className="font-bold text-foreground">QAR {monthlyDeduction}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-sm font-medium">Reason</label>
            <textarea {...register('reason')} rows={3} className="w-full px-3.5 py-2.5 text-base sm:text-sm border rounded-xl resize-none bg-background" placeholder="Provide reason for loan..." />
            {errors.reason && <p className="text-xs text-destructive">{errors.reason.message}</p>}
          </div>
        </form>

        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-border bg-muted/30 flex items-center justify-end gap-2.5 shrink-0">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2.5 min-h-[44px] border border-input rounded-xl hover:bg-muted transition-colors text-xs sm:text-sm font-semibold"
          >
            Cancel
          </button>
          <button 
            form="loan-form"
            type="submit" 
            disabled={isSubmitting} 
            className="flex items-center justify-center px-6 py-2.5 min-h-[44px] bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 text-xs sm:text-sm font-semibold shadow-sm"
          >
            {isSubmitting ? 'Saving...' : <><Send className="h-4 w-4 mr-2" />{initialData ? 'Update Loan' : 'Submit Request'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
