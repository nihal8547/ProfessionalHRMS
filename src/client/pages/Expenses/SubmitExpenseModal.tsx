import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Send, FileText } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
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
      const res = await api.get('/employees');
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
      reset({
        employeeId: initialData.employeeId,
        category: initialData.category,
        amount: initialData.amount,
        description: initialData.description,
        claimDate: initialData.claimDate ? new Date(initialData.claimDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      });
    } else {
      reset({
        category: 'Travel & Accommodation',
        claimDate: new Date().toISOString().split('T')[0]
      });
    }
  }, [initialData, isOpen]);

  const onSubmit = async (data: ExpenseFormValues) => {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
        await api.put(`/expenses/${initialData.id}`, data);
      } else {
        await api.post('/expenses/submit', data);
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save expense', error);
      alert(error.response?.data?.message || 'Failed to save expense.');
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
            <FileText className="h-5 w-5 mr-2 text-primary" />
            {initialData ? 'Edit Expense Claim' : 'Submit Expense Claim'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="expense-form" onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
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
            <select {...register('category')} className="w-full px-3 py-2 border rounded-md focus:ring-primary/50 focus:border-primary">
              <option value="Travel & Accommodation">Travel & Accommodation</option>
              <option value="Client Entertainment">Client Entertainment</option>
              <option value="Office Supplies">Office Supplies</option>
              <option value="Transportation">Transportation</option>
              <option value="Other">Other</option>
            </select>
            {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Amount (QAR)</label>
              <input type="number" step="0.01" {...register('amount')} className="w-full px-3 py-2 border rounded-md" placeholder="e.g. 150" />
              {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Claim Date</label>
              <input type="date" {...register('claimDate')} className="w-full px-3 py-2 border rounded-md" />
              {errors.claimDate && <p className="text-xs text-destructive">{errors.claimDate.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Description</label>
            <textarea {...register('description')} rows={3} className="w-full px-3 py-2 border rounded-md resize-none" placeholder="Details of the expense..." />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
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
            form="expense-form"
            type="submit" 
            disabled={isSubmitting} 
            className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 text-sm font-medium"
          >
            {isSubmitting ? 'Saving...' : <><Send className="h-4 w-4 mr-2" /> {initialData ? 'Update Claim' : 'Submit Claim'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
