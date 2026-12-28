import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/useToast';
import { Check, FileText } from 'lucide-react';
import { Avatar, Button, EmptyState, KeyValues, LoadingState, PageHeader, Split } from '@/components/ui';

export default function OnboardingChecklist() {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: candidates = [], isLoading } = useQuery({
    queryKey: ['candidates'],
    queryFn: async () => {
      const res = await api.get('/onboarding');
      return res.data.data;
    }
  });

  const candidate = candidates.find((c: any) => c.id === candidateId);
  const checklist = candidate?.onboarding;

  const updateChecklistMutation = useMutation({
    mutationFn: async (updates: any) => {
      const res = await api.patch(`/onboarding/${candidateId}/checklist`, updates);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      if (data.data.qidIssued) {
        toast({ title: 'New employee added', description: 'The QID is issued, so this person is now in your employee list.', type: 'success' });
        navigate('/employees');
      }
    }
  });

  if (isLoading) return <LoadingState />;
  if (!candidate || !checklist) {
    return (
      <div className="space-y-6">
        <PageHeader back={{ label: 'Candidates', to: '/recruitment' }} title="No checklist for this person" />
        <div className="rounded-2xl bg-card"><EmptyState title="The checklist starts when you mark someone as hired">Go back to candidates and choose Mark as hired.</EmptyState></div>
      </div>
    );
  }

  const steps = [
    { key: 'offerLetterSigned', label: 'Offer letter signed', hint: 'Keep the signed copy.' },
    { key: 'visaApplied', label: 'Work visa applied', hint: 'Apply with the Ministry of Interior.' },
    { key: 'visaApproved', label: 'Work visa approved', hint: 'Send the visa copy to the person.' },
    { key: 'medicalCommissionPassed', label: 'Medical commission passed', hint: 'Book it after the person arrives.' },
    { key: 'fingerprintsDone', label: 'Fingerprints completed', hint: 'Book it with the Ministry of Interior.' },
    { key: 'qidIssued', label: 'QID issued', hint: `Adds ${candidate.firstName} to your employee list.` },
  ];

  const handleToggle = (key: string, currentValue: boolean) => {
    updateChecklistMutation.mutate({ [key]: !currentValue });
  };

  const name = `${candidate.firstName} ${candidate.lastName}`;
  const nextIndex = steps.findIndex(s => !checklist[s.key]);
  const completedSteps = steps.filter(s => checklist[s.key]).length;

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ label: 'Candidates', to: '/recruitment' }}
        title={completedSteps === steps.length ? `${name} is on your team` : `Getting ${name} ready to start`}
        description={completedSteps === steps.length
          ? `All ${steps.length} steps are done. ${candidate.firstName} is in your employee list.`
          : `${completedSteps} of ${steps.length} steps are done. When the QID is issued, ${candidate.firstName} moves to your employee list by itself.`}
      />
      <Split
        aside={
          <section className="rounded-2xl bg-card p-6">
            <div className="mb-3 flex items-center gap-4">
              <Avatar name={name} size={56} />
              <div className="min-w-0">
                <div className="text-lg font-medium">{name}</div>
                <div className="text-sm text-muted-foreground">{candidate.appliedPosition}</div>
              </div>
            </div>
            <KeyValues items={[
              ['Phone', candidate.phone || '-'],
              ['Email', candidate.email || '-'],
              ['Nationality', candidate.nationality || '-'],
              ['Passport', candidate.passportNumber || 'Not added'],
              ['Asked for', candidate.expectedSalary ? `${Number(candidate.expectedSalary).toLocaleString()} QAR` : '-'],
            ]} />
            {candidate.cvUrl && (
              <a href={candidate.cvUrl} target="_blank" rel="noreferrer" className="mt-4 block">
                <Button variant="outline" className="w-full"><FileText className="h-[1.125rem] w-[1.125rem]" />Open CV</Button>
              </a>
            )}
          </section>
        }
      >
        <ol className="space-y-2.5">
          {steps.map((step, index) => {
            const isCompleted = checklist[step.key];
            const isNext = index === nextIndex;
            return (
              <li key={step.key} className={cn('flex flex-wrap items-center gap-4 rounded-2xl px-5 py-4', isNext ? 'bg-soft text-soft-foreground' : 'bg-card')}>
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-medium', isCompleted ? 'bg-primary text-primary-foreground' : isNext ? 'bg-card text-foreground' : 'bg-muted')}>
                  {isCompleted ? <Check className="h-5 w-5" /> : index + 1}
                </span>
                <div className="min-w-0 flex-[1_1_180px]">
                  <div className="text-lg font-medium">{step.label}</div>
                  <div className="text-sm text-muted-foreground">{isCompleted ? 'Done' : isNext ? `This is the next step. ${step.hint}` : step.hint}</div>
                </div>
                {isCompleted
                  ? <Button variant="ghost" disabled={updateChecklistMutation.isPending} onClick={() => handleToggle(step.key, isCompleted)}>Undo</Button>
                  : <Button variant={isNext ? 'primary' : 'outline'} disabled={updateChecklistMutation.isPending} onClick={() => handleToggle(step.key, isCompleted)}>Mark as done</Button>}
              </li>
            );
          })}
        </ol>
      </Split>
    </div>
  );
}
