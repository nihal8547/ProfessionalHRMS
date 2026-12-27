import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { Button, Dialog, Field, Note, inputClass } from '@/components/ui';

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
        toast({ title: 'Loan saved', type: 'success' });
      } else {
        await api.post('/loans/issue', data);
        toast({ title: 'Loan sent for approval', type: 'success' });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Failed to save loan', error);
      toast({
        title: 'That did not work',
        description: error.response?.data?.message || 'Failed to save loan request.',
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
      title={initialData ? 'Change the loan' : 'Give a loan'}
      footer={
            <>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" form="loan-form" isLoading={isSubmitting}>{initialData ? 'Save changes' : 'Send for approval'}</Button>
            </>
          }
    >
        

        <form id="loan-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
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

          <Field label="What kind?" error={errors.type?.message}><select {...register('type')} className={inputClass}>
              <option value="Personal Loan">Personal Loan</option>
              <option value="Salary Advance">Salary Advance</option>
              <option value="Emergency Loan">Emergency Loan</option>
            </select></Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <Field label="How much? (QAR)" error={errors.totalAmount?.message}><input type="number" {...register('totalAmount')} className={inputClass} placeholder="e.g. 5000" /></Field>
            <Field label="Pay back over (months)" error={errors.installments?.message}><input type="number" {...register('installments')} className={inputClass} min="1" max="60" /></Field>
          </div>

          {totalAmount > 0 && installments > 0 && (
            <Note>Comes off the salary each month: <b className="font-medium">{monthlyDeduction} QAR</b></Note>
          )}

          <Field label="What is it for?" error={errors.reason?.message}><textarea {...register('reason')} rows={3} className={inputClass} placeholder="Provide reason for loan..." /></Field>
        </form>
    </Dialog>
  );
}
