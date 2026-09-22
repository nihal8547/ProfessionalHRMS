import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, Banknote } from 'lucide-react';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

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
      const res = await api.get('/employees');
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
        employeeId: initialData.employeeId,
        type: initialData.type,
        totalAmount: initialData.totalAmount,
        installments: initialData.installments,
        reason: initialData.reason || '',
      });
    } else {
      reset({ type: 'Personal Loan', installments: 1 });
    }
  }, [initialData, isOpen]);

  const totalAmount = watch('totalAmount');
  const installments = watch('installments');
  const monthlyDeduction = totalAmount && installments ? (totalAmount / installments).toFixed(2) : 0;

  const onSubmit = async (data: LoanFormValues) => {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
        await api.put(`/loans/${initialData.id}`, data);
      } else {
        await api.post('/loans/issue', data);
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save loan', error);
      alert(error.response?.data?.message || 'Failed to save loan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-lg rounded-xl border border-border shadow-lg flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold flex items-center">
            <Banknote className="h-5 w-5 mr-2 text-primary" />
            {initialData ? 'Edit Loan' : 'Issue New Loan'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="loan-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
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
            <select {...register('type')} className="w-full px-3 py-2 border rounded-md focus:ring-primary/50 focus:border-primary">
              <option value="Personal Loan">Personal Loan</option>
              <option value="Salary Advance">Salary Advance</option>
              <option value="Emergency Loan">Emergency Loan</option>
            </select>
            {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Total Amount (QAR)</label>
              <input type="number" {...register('totalAmount')} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. 5000" />
              {errors.totalAmount && <p className="text-xs text-destructive">{errors.totalAmount.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Number of Installments</label>
              <input type="number" {...register('installments')} className="w-full px-3 py-2 border rounded-md" min="1" max="60" />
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
            <textarea {...register('reason')} rows={3} className="w-full px-3 py-2 border rounded-md resize-none" placeholder="Provide reason for loan..." />
            {errors.reason && <p className="text-xs text-destructive">{errors.reason.message}</p>}
          </div>
        </form>

        <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-end">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 border border-input rounded-md hover:bg-muted transition-colors mr-3 text-sm font-medium"
          >
            Cancel
          </button>
          <button 
            form="loan-form"
            type="submit" 
            disabled={isSubmitting} 
            className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 text-sm font-medium"
          >
            {isSubmitting ? 'Saving...' : <><Send className="h-4 w-4 mr-2" />{initialData ? 'Update Loan' : 'Submit Request'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
