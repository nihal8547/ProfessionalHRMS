import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { Button, Choices, EmptyState, Field, LoadingState, Note, PageHeader, Status, inputClass } from '@/components/ui';

const RATING = ['Poor', 'Fair', 'Good', 'Strong', 'Best'];

function Rating({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div role="group" aria-label="Rating" className="grid grid-cols-5 gap-2">
      {RATING.map((word, i) => (
        <button
          key={word}
          type="button"
          aria-pressed={value === i + 1}
          onClick={() => onChange(i + 1)}
          className={cn('rounded-lg border py-2.5 text-center', value === i + 1 ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card hover:bg-muted')}
        >
          <span className="block text-lg font-medium">{i + 1}</span>
          <span className="block text-xs">{word}</span>
        </button>
      ))}
    </div>
  );
}

function Answer({ who, q, value }: { who: string; q: any; value: any }) {
  return (
    <div className="rounded-xl bg-muted p-4">
      <div className="text-xs text-muted-foreground">{who}</div>
      <div className="mt-1 whitespace-pre-wrap">
        {!value ? <span className="text-muted-foreground">No answer yet</span> : q.type === 'rating' ? `${value} of 5, ${(RATING[Number(value) - 1] || '').toLowerCase()}` : value}
      </div>
    </div>
  );
}

export default function AppraisalEvaluation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [rating, setRating] = useState<number>(0);
  const [comments, setComments] = useState('');

  const { data: appraisal, isLoading } = useQuery({
    queryKey: ['performance-appraisals', id],
    queryFn: async () => {
      const res = await api.get('/performance/appraisals');
      return res.data.data.find((a: any) => a.id === id);
    }
  });

  const submitSelfEvaluation = useMutation({
    mutationFn: async (data: any) => {
      await api.put(`/performance/appraisals/${id}/self-evaluation`, { selfEvaluation: data });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['performance-appraisals'] });
      queryClient.invalidateQueries({ queryKey: ['appraisals'] });
      toast({ title: 'Review sent', description: 'Your manager can read it now.', type: 'success' });
      navigate('/performance/appraisals');
    },
    onError: (err: any) => {
      toast({ title: 'Not sent', description: err.response?.data?.message || 'Please try again.', type: 'error' });
    }
  });

  const submitManagerEvaluation = useMutation({
    mutationFn: async (data: any) => {
      await api.put(`/performance/appraisals/${id}/manager-evaluation`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['performance-appraisals'] });
      queryClient.invalidateQueries({ queryKey: ['appraisals'] });
      toast({ title: 'Review sent', description: 'The review is finished.', type: 'success' });
      navigate('/performance/appraisals');
    },
    onError: (err: any) => {
      toast({ title: 'Not sent', description: err.response?.data?.message || 'Please try again.', type: 'error' });
    }
  });

  if (isLoading) return <LoadingState />;
  if (!appraisal) return <div className="rounded-2xl bg-card"><EmptyState title="Review not found">It may have been deleted.</EmptyState></div>;

  const isEmployee = user?.id === appraisal.employee.userId;
  const isManager = !isEmployee; // Simplified auth check

  const canEditSelf = isEmployee && appraisal.status === 'SELF_EVALUATION_PENDING';
  const canEditManager = isManager && appraisal.status === 'MANAGER_EVALUATION_PENDING';
  const template = appraisal.template;
  const first = appraisal.employee.firstName;
  const fullName = `${first} ${appraisal.employee.lastName}`;

  const handleSave = () => {
    if (canEditSelf) {
      submitSelfEvaluation.mutate(answers);
    } else if (canEditManager) {
      submitManagerEvaluation.mutate({
        managerEvaluation: answers,
        rating,
        comments
      });
    }
  };

  const renderQuestion = (q: any, isSelf: boolean) => {
    const value = answers[q.id] || '';
    const readOnly = isSelf ? !canEditSelf : !canEditManager;

    const answer = (v: any) => setAnswers({ ...answers, [q.id]: v });

    if (readOnly) return null;
    if (q.type === 'rating') return <Rating value={Number(value)} onChange={(v) => answer(String(v))} />;
    if (q.type === 'yes_no') {
      return <Choices label={q.text} value={value} onChange={answer} options={[{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }]} />;
    }
    return <textarea aria-label={q.text} rows={4} className={inputClass} placeholder={isSelf ? 'Write in your own words' : 'Write what you saw'} value={value} onChange={(e) => answer(e.target.value)} />;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ label: 'Reviews', onClick: () => navigate(isEmployee ? '/ess/appraisals' : '/performance/appraisals') }}
        title={isEmployee ? `Your ${appraisal.reviewPeriod} review` : `Review ${fullName}`}
        description={canEditManager
          ? `${appraisal.reviewPeriod}. Read what ${first} wrote, then add yours beside it.`
          : canEditSelf ? 'Write about your own work. Your manager reads it before writing their part.' : appraisal.reviewPeriod}
        actions={<Status value={appraisal.status} label={appraisal.status === 'COMPLETED' ? 'Finished' : undefined} />}
      />

      {!template ? (
        <div className="rounded-2xl bg-card"><EmptyState title="No questions in this review">Delete it and start again with a template.</EmptyState></div>
      ) : (
        <section className="rounded-2xl bg-card px-5 sm:px-7">
          {isManager && appraisal.status === 'SELF_EVALUATION_PENDING' && (
            <div className="pt-6"><Note tone="wait">{first} has not sent the self review yet. You can write yours after that.</Note></div>
          )}
          {template.questions?.map((q: any) => (
            <div key={q.id} className="border-b border-border py-6">
              <h2 className="mb-3 text-lg font-medium">{q.text}</h2>
              <div className="grid items-start gap-5 lg:grid-cols-2">
                {canEditSelf
                  ? <div className="lg:col-span-2">{renderQuestion(q, true)}</div>
                  : <Answer who={isEmployee ? 'You wrote' : `${first} wrote`} q={q} value={appraisal.selfEvaluation?.[q.id]} />}
                {canEditManager
                  ? <div><div className="mb-1.5 text-sm font-medium">{q.type === 'rating' ? 'Your rating' : 'Your answer'}</div>{renderQuestion(q, false)}</div>
                  : appraisal.managerEvaluation && <Answer who={isEmployee ? 'Your manager wrote' : 'Manager wrote'} q={q} value={appraisal.managerEvaluation?.[q.id]} />}
              </div>
            </div>
          ))}

          {canEditManager ? (
            <div className="grid grid-cols-1 gap-6 py-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div>
                <div className="mb-1.5 text-sm font-medium">Final rating</div>
                <Rating value={rating} onChange={setRating} />
                <Field label="Or an exact number" className="mt-4 max-w-[200px]">
                  <input type="number" min="1" max="5" step="0.5" className={inputClass} value={rating || ''} onChange={(e) => setRating(parseFloat(e.target.value) || 0)} />
                </Field>
              </div>
              <Field label="Overall comments">
                <textarea rows={5} className={inputClass} placeholder={`What should ${first} keep doing, and what should change?`} value={comments} onChange={(e) => setComments(e.target.value)} />
              </Field>
            </div>
          ) : (appraisal.rating || appraisal.comments) && (
            <div className="py-6">
              <h2 className="text-lg font-medium">Final rating</h2>
              <p className="mt-1 text-3xl font-medium">{appraisal.rating ? `${Number(appraisal.rating)} of 5` : 'Not given'}</p>
              {appraisal.comments && <p className="mt-3 max-w-[70ch] whitespace-pre-wrap">{appraisal.comments}</p>}
            </div>
          )}

          {(canEditSelf || canEditManager) && (
            <div className="pb-6 pt-2">
              <Button size="lg" onClick={handleSave} isLoading={submitSelfEvaluation.isPending || submitManagerEvaluation.isPending}>Send review</Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
