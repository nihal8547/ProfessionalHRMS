import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { ArrowLeft, CheckCircle2, Circle, FileSignature, Briefcase, HeartPulse, Fingerprint, CreditCard } from 'lucide-react';
import { StatusCard } from '@/components/ui/StatusCard';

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
        alert("Success! Candidate's QID is issued. They have been officially converted to an Employee!");
        navigate('/employees');
      }
    }
  });

  if (isLoading) return <div>Loading...</div>;
  if (!candidate || !checklist) return <div>Candidate or checklist not found. (Make sure status is HIRED)</div>;

  const steps = [
    { key: 'offerLetterSigned', label: 'Offer Letter Signed', icon: FileSignature },
    { key: 'visaApplied', label: 'Work Visa Applied', icon: Briefcase },
    { key: 'visaApproved', label: 'Work Visa Approved', icon: CheckCircle2 },
    { key: 'medicalCommissionPassed', label: 'Medical Commission Passed', icon: HeartPulse },
    { key: 'fingerprintsDone', label: 'Fingerprints Completed', icon: Fingerprint },
    { key: 'qidIssued', label: 'QID Issued (Converts to Employee)', icon: CreditCard },
  ];

  const handleToggle = (key: string, currentValue: boolean) => {
    updateChecklistMutation.mutate({ [key]: !currentValue });
  };

  const completedSteps = steps.filter(s => checklist[s.key]).length;
  const progress = Math.round((completedSteps / steps.length) * 100);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <button 
        onClick={() => navigate('/recruitment')}
        className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Pipeline
      </button>

      <div className="flex justify-between items-center bg-card p-6 rounded-xl border border-border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {candidate.firstName} {candidate.lastName}
          </h1>
          <p className="text-muted-foreground mt-1">
            {candidate.appliedPosition} | {candidate.nationality}
          </p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-primary">{progress}%</div>
          <div className="text-sm text-muted-foreground">Onboarding Progress</div>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30">
          <h2 className="font-semibold">Qatar Immigration & Onboarding Steps</h2>
        </div>
        <div className="divide-y divide-border">
          {steps.map((step, index) => {
            const isCompleted = checklist[step.key];
            const Icon = step.icon;
            
            return (
              <div 
                key={step.key} 
                className={`p-4 flex items-center justify-between transition-colors hover:bg-muted/30 cursor-pointer ${isCompleted ? 'bg-green-50/30' : ''}`}
                onClick={() => handleToggle(step.key, isCompleted)}
              >
                <div className="flex items-center space-x-4">
                  <div className={`p-2 rounded-full ${isCompleted ? 'bg-green-100 text-green-600' : 'bg-muted text-muted-foreground'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`font-medium ${isCompleted ? 'text-green-700' : 'text-foreground'}`}>
                      {index + 1}. {step.label}
                    </h3>
                  </div>
                </div>
                <div>
                  {isCompleted ? (
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  ) : (
                    <Circle className="w-6 h-6 text-muted-foreground/50" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {progress === 100 && (
        <div className="p-4 bg-green-50 text-green-800 rounded-lg border border-green-200">
          <strong>All Steps Completed!</strong> This candidate has been automatically synced to the main Employee database.
        </div>
      )}
    </div>
  );
}
