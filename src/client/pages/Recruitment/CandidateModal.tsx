import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, AlertTriangle } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

const schema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  passportNumber: z.string().optional(),
  nationality: z.string().optional(),
  appliedPosition: z.string().min(2, 'Position is required'),
  expectedSalary: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface CandidateModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidate?: any; // If provided, we are in edit mode
}

export default function CandidateModal({ isOpen, onClose, candidate }: CandidateModalProps) {
  const queryClient = useQueryClient();
  const [apiError, setApiError] = React.useState('');

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: candidate ? {
      firstName: candidate.firstName,
      lastName: candidate.lastName,
      email: candidate.email,
      phone: candidate.phone || '',
      passportNumber: candidate.passportNumber || '',
      nationality: candidate.nationality || '',
      appliedPosition: candidate.appliedPosition,
      expectedSalary: candidate.expectedSalary?.toString() || '',
    } : {}
  });

  // Reset form when candidate changes or modal opens
  React.useEffect(() => {
    if (candidate) {
      reset({
        firstName: candidate.firstName,
        lastName: candidate.lastName,
        email: candidate.email,
        phone: candidate.phone || '',
        passportNumber: candidate.passportNumber || '',
        nationality: candidate.nationality || '',
        appliedPosition: candidate.appliedPosition,
        expectedSalary: candidate.expectedSalary?.toString() || '',
      });
    } else {
      reset({});
    }
  }, [candidate, isOpen, reset]);

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = { ...data, expectedSalary: data.expectedSalary ? Number(data.expectedSalary) : undefined };
      if (candidate) {
        const res = await api.put(`/onboarding/${candidate.id}`, payload);
        return res.data;
      } else {
        const res = await api.post('/onboarding', payload);
        return res.data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      reset();
      onClose();
    },
    onError: (error: any) => {
      setApiError(error.response?.data?.message || 'An error occurred');
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-2xl rounded-xl shadow-lg border border-border flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">{candidate ? 'Edit Candidate' : 'Add New Candidate'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="p-6 space-y-5 overflow-y-auto">
          {apiError && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-start">
              <AlertTriangle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
              {apiError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">First Name <span className="text-destructive">*</span></label>
              <input type="text" {...register('firstName')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
              {errors.firstName && <p className="text-sm text-destructive mt-1">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Last Name <span className="text-destructive">*</span></label>
              <input type="text" {...register('lastName')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
              {errors.lastName && <p className="text-sm text-destructive mt-1">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Email <span className="text-destructive">*</span></label>
              <input type="email" {...register('email')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
              {errors.email && <p className="text-sm text-destructive mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Phone</label>
              <input type="text" {...register('phone')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Position Applied For <span className="text-destructive">*</span></label>
              <input type="text" {...register('appliedPosition')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
              {errors.appliedPosition && <p className="text-sm text-destructive mt-1">{errors.appliedPosition.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Expected Salary (QAR)</label>
              <input type="number" {...register('expectedSalary')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Nationality</label>
              <input type="text" {...register('nationality')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Passport Number</label>
              <input type="text" {...register('passportNumber')} className="w-full px-3 py-2 border border-input rounded-md text-sm" />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-border mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-input text-foreground rounded-md hover:bg-muted transition-colors text-sm font-medium">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors text-sm font-medium disabled:opacity-50">
              {mutation.isPending ? 'Saving...' : (candidate ? 'Update Candidate' : 'Add Candidate')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
