import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, FileText } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { SearchableSelect } from '@/components/ui/SearchableSelect';

const expenseSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  category: z.enum(['Travel & Accommodation', 'Client Entertainment', 'Office Supplies', 'Transportation', 'Other']),
  amount: z.coerce.number().min(1, 'Amount must be at least 1'),
  description: z.string().min(5, 'Description is required'),
  claimDate: z.string().min(1, 'Date is required')
});

type ExpenseFormValues = z.infer<typeof expenseSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export default function SubmitExpenseModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: employees = [], isLoading: isLoadingEmployees } = useQuery({
    queryKey: ['employees-list'],
    queryFn: async () => {
      const res = await api.get('/employees?limit=1000');
      return res.data.data;
    },
    enabled: isOpen
  });

  const { register, handleSubmit, control, formState: { errors }, reset } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: 'Travel & Accommodation',
      claimDate: new Date().toISOString().split('T')[0]
    }
  });

  useEffect(() => {
    if (initialData) {
      let claimDateStr = '';
      if (initialData.claimDate) {
        try {
          claimDateStr = format(new Date(initialData.claimDate), 'yyyy-MM-dd');
        } catch {
          claimDateStr = String(initialData.claimDate).split('T')[0];
        }
      }
      reset({
        employeeId: initialData.employeeId || initialData.employee?.id || '',
        category: initialData.category || 'Travel & Accommodation',
        amount: Number(initialData.amount) || 0,
        description: initialData.description || '',
        claimDate: claimDateStr || format(new Date(), 'yyyy-MM-dd'),
      });
    } else {
      reset({
        employeeId: '',
        category: 'Travel & Accommodation',
        amount: 0,
        description: '',
        claimDate: format(new Date(), 'yyyy-MM-dd')
      });
    }
  }, [initialData, isOpen, reset]);

  const onSubmit = async (data: ExpenseFormValues) => {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
        await api.put(`/expenses/${initialData.id}`, data);
        toast({ title: 'Success', description: 'Expense claim updated successfully', type: 'success' });
      } else {
        await api.post('/expenses/submit', data);
        toast({ title: 'Success', description: 'Expense claim submitted successfully', type: 'success' });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save expense', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save expense claim.',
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
            <FileText className="h-5 w-5 mr-2 text-primary" />
            {initialData ? 'Edit Expense Claim' : 'Submit Expense Claim'}
          </h2>
          <button onClick={onClose} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="expense-form" onSubmit={handleSubmit(onSubmit)} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-6">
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
            <label className="text-sm font-medium">Category</label>
            <select {...register('category')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary">
              <option value="Travel & Accommodation">Travel & Accommodation</option>
              <option value="Client Entertainment">Client Entertainment</option>
              <option value="Office Supplies">Office Supplies</option>
              <option value="Transportation">Transportation</option>
              <option value="Other">Other</option>
            </select>
            {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Amount (QAR)</label>
              <input type="number" step="0.01" {...register('amount')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background" placeholder="e.g. 150" />
              {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Claim Date</label>
              <input type="date" {...register('claimDate')} className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm border rounded-xl bg-background" />
              {errors.claimDate && <p className="text-xs text-destructive">{errors.claimDate.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Description</label>
            <textarea {...register('description')} rows={3} className="w-full px-3.5 py-2.5 text-base sm:text-sm border rounded-xl resize-none bg-background" placeholder="Details of the expense..." />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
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
            form="expense-form"
            type="submit" 
            disabled={isSubmitting} 
            className="flex items-center justify-center px-6 py-2.5 min-h-[44px] bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 text-xs sm:text-sm font-semibold shadow-sm"
          >
            {isSubmitting ? 'Saving...' : <><Send className="h-4 w-4 mr-2" /> {initialData ? 'Update Claim' : 'Submit Claim'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
