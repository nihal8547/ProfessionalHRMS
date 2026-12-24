import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, Save } from 'lucide-react';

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
      toast({ title: 'Success', description: 'Self-evaluation submitted successfully', type: 'success' });
      navigate('/performance/appraisals');
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to submit self-evaluation', type: 'error' });
    }
  });

  const submitManagerEvaluation = useMutation({
    mutationFn: async (data: any) => {
      await api.put(`/performance/appraisals/${id}/manager-evaluation`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['performance-appraisals'] });
      toast({ title: 'Success', description: 'Manager evaluation submitted successfully', type: 'success' });
      navigate('/performance/appraisals');
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to submit evaluation', type: 'error' });
    }
  });

  if (isLoading) return <div className="p-6">Loading evaluation...</div>;
  if (!appraisal) return <div className="p-6">Appraisal not found.</div>;

  const isEmployee = user?.id === appraisal.employee.userId;
  const isManager = !isEmployee; // Simplified auth check

  const canEditSelf = isEmployee && appraisal.status === 'SELF_EVALUATION_PENDING';
  const canEditManager = isManager && appraisal.status === 'MANAGER_EVALUATION_PENDING';
  const template = appraisal.template;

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

    if (q.type === 'rating') {
      return (
        <select 
          className="border p-2 rounded-md w-full max-w-xs"
          value={value}
          disabled={readOnly}
          onChange={e => setAnswers({...answers, [q.id]: e.target.value})}
        >
          <option value="">Select rating...</option>
          {[1,2,3,4,5].map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      );
    }
    if (q.type === 'yes_no') {
      return (
        <div className="flex gap-4">
          <label className="flex items-center gap-2">
            <input type="radio" name={`${isSelf ? 'self' : 'mgr'}_${q.id}`} value="Yes" checked={value === 'Yes'} onChange={e => setAnswers({...answers, [q.id]: 'Yes'})} disabled={readOnly} /> Yes
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name={`${isSelf ? 'self' : 'mgr'}_${q.id}`} value="No" checked={value === 'No'} onChange={e => setAnswers({...answers, [q.id]: 'No'})} disabled={readOnly} /> No
          </label>
        </div>
      );
    }
    return (
      <textarea 
        className="border p-2 rounded-md w-full min-h-[100px]"
        value={value}
        disabled={readOnly}
        onChange={e => setAnswers({...answers, [q.id]: e.target.value})}
      />
    );
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <button 
        onClick={() => navigate('/performance/appraisals')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft size={20} /> Back to Appraisals
      </button>

      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <h1 className="text-2xl font-semibold mb-2">Performance Evaluation</h1>
        <p className="text-gray-600">Employee: {appraisal.employee.firstName} {appraisal.employee.lastName}</p>
        <p className="text-gray-600">Review Period: {appraisal.reviewPeriod}</p>
        <p className="text-gray-600">Status: <span className="font-medium text-blue-600">{appraisal.status.replace(/_/g, ' ')}</span></p>
      </div>

      {!template ? (
        <div className="bg-yellow-50 text-yellow-800 p-4 rounded-lg">No template assigned to this appraisal.</div>
      ) : (
        <div className="space-y-8">
          {/* Self Evaluation Section */}
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="bg-gray-50 p-4 border-b">
              <h2 className="text-lg font-medium">Self Evaluation</h2>
            </div>
            <div className="p-6 space-y-6">
              {template.questions?.map((q: any, i: number) => (
                <div key={q.id}>
                  <label className="block font-medium mb-2">{i + 1}. {q.text}</label>
                  {isEmployee || (!isEmployee && appraisal.selfEvaluation) ? (
                    canEditSelf ? renderQuestion(q, true) : (
                      <div className="bg-gray-50 p-3 rounded-md border text-gray-700">
                        {appraisal.selfEvaluation?.[q.id] || <span className="italic text-gray-400">No response</span>}
                      </div>
                    )
                  ) : (
                    <div className="text-gray-500 italic">Pending employee submission.</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Manager Evaluation Section */}
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="bg-gray-50 p-4 border-b">
              <h2 className="text-lg font-medium">Manager Evaluation</h2>
            </div>
            <div className="p-6 space-y-6">
              {template.questions?.map((q: any, i: number) => (
                <div key={q.id}>
                  <label className="block font-medium mb-2">{i + 1}. {q.text}</label>
                  {isManager && canEditManager ? renderQuestion(q, false) : (
                    <div className="bg-gray-50 p-3 rounded-md border text-gray-700">
                      {appraisal.managerEvaluation?.[q.id] || <span className="italic text-gray-400">No response</span>}
                    </div>
                  )}
                </div>
              ))}
              
              <div className="border-t pt-6">
                <label className="block font-medium mb-2">Final Rating (1-5)</label>
                {canEditManager ? (
                   <input type="number" min="1" max="5" step="0.5" className="border p-2 rounded-md" value={rating} onChange={e => setRating(parseFloat(e.target.value))} />
                ) : (
                  <div className="font-medium text-lg">{appraisal.rating || 'N/A'}</div>
                )}
              </div>
              
              <div>
                <label className="block font-medium mb-2">Overall Comments</label>
                {canEditManager ? (
                   <textarea className="border p-2 rounded-md w-full min-h-[100px]" value={comments} onChange={e => setComments(e.target.value)} />
                ) : (
                  <div className="bg-gray-50 p-3 rounded-md border text-gray-700 min-h-[100px]">
                    {appraisal.comments || 'N/A'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {(canEditSelf || canEditManager) && (
        <div className="mt-6 flex justify-end">
          <button 
            onClick={handleSave}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
          >
            <Save size={20} /> Submit Evaluation
          </button>
        </div>
      )}
    </div>
  );
}
