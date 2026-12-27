import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Button, Dialog, Field, inputClass } from '@/components/ui';

export const EXPENSE_CATEGORIES = ['Travel & Accommodation', 'Client Entertainment', 'Office Supplies', 'Transportation', 'Other'] as const;

const expenseSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  category: z.enum(EXPENSE_CATEGORIES),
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
        await api.put(`/expenses/${initialData.id}`, { ...data, status: initialData.status });
        toast({ title: 'Claim saved', type: 'success' });
      } else {
        await api.post('/expenses/submit', data);
        toast({ title: 'Claim added', type: 'success' });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save expense', error);
      toast({
        title: 'That did not work',
        description: error.response?.data?.message || 'Failed to save expense claim.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog
      onClose={onClose}
      title={initialData ? 'Change the claim' : 'Add a claim'}
      footer={
            <>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" form="expense-form" isLoading={isSubmitting}>{initialData ? 'Save changes' : 'Add claim'}</Button>
            </>
          }
    >
        

        <form id="expense-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Field label="Who?" error={errors.employeeId?.message}><SearchableSelect
              name="employeeId"
              control={control}
              options={employees.map((emp: any) => ({ 
                value: emp.id, 
                label: `${emp.firstName} ${emp.lastName} (${emp.empCode})` 
              }))}
              placeholder="Search employee..."
              isLoading={isLoadingEmployees}
            /></Field>

          <Field label="What kind?" error={errors.category?.message}><select {...register('category')} className={inputClass}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <Field label="How much? (QAR)" error={errors.amount?.message}><input type="number" step="0.01" {...register('amount')} className={inputClass} placeholder="e.g. 150" /></Field>
            <Field label="When was it spent?" error={errors.claimDate?.message}><input type="date" {...register('claimDate')} className={inputClass} /></Field>
          </div>

          <Field label="What was it for?" error={errors.description?.message}><textarea {...register('description')} rows={3} className={inputClass} placeholder="Details of the expense..." /></Field>
        </form>
    </Dialog>
  );
}
