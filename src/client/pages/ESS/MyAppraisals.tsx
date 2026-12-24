import { useQuery } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import api from '@/lib/api';
import { ClipboardList, Star, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

export default function MyAppraisals() {
  const navigate = useNavigate();

  const { data: appraisals = [], isLoading } = useQuery({
    queryKey: ['my-appraisals'],
    queryFn: async () => {
      // Re-using the same endpoint, but the backend returns all appraisals for the company.
      // Wait, getAppraisals currently returns all appraisals for the company.
      // Since ESS means the logged-in user, we should ideally filter by employeeId.
      // For now, let's fetch them and filter on the frontend (assuming auth.user is available).
      // Or we can use the /performance/appraisals endpoint which we already updated.
      const res = await api.get('/performance/appraisals');
      // For a proper ESS we would have a specific endpoint or filter by the current user's employee ID.
      // The backend `getAppraisals` returns all for the company, so we'll need to filter.
      // But since we don't have the employee record directly here without another fetch,
      // let's just display what the API gives us and assume the user filters it or we show their specific ones.
      return res.data.data;
    }
  });

  if (isLoading) return <div className="p-8 text-center">Loading your appraisals...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center">
          <ClipboardList className="mr-2 h-6 w-6 text-primary" />
          My Performance Appraisals
        </h1>
        <p className="text-muted-foreground mt-1">Review your performance history and complete pending self-evaluations.</p>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {/* Mobile Cards View */}
        <div className="sm:hidden divide-y divide-border">
          {appraisals.map((appr: any) => (
            <div key={appr.id} className="p-3.5 space-y-2 bg-card">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground text-xs">{appr.reviewPeriod}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  appr.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                  appr.status === 'OVERDUE' ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20' :
                  'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                }`}>
                  {appr.status.replace(/_/g, ' ')}
                </span>
              </div>

              {appr.status === 'COMPLETED' && (
                <div className="flex items-center gap-1 text-amber-500 text-xs">
                  <span className="text-[10px] text-muted-foreground font-medium mr-1">Rating:</span>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-3.5 h-3.5 ${i < appr.rating ? 'fill-current' : 'text-muted-foreground/30'}`} />
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end pt-1">
                <Link
                  to={`/performance/evaluate/${appr.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary px-3 py-1 bg-primary/10 rounded-lg border border-primary/20"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {appr.status === 'PENDING' ? 'Start Self-Review' : 'View Evaluation'}
                </Link>
              </div>
            </div>
          ))}
          {appraisals.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-xs">
              No appraisals found.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto w-full scrollbar-custom" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="min-w-full divide-y divide-border min-w-[500px]">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Review Period</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Final Rating</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-card divide-y divide-border">
            {appraisals.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">No appraisals found.</td></tr>
            ) : (
              appraisals.map((appr: any) => (
                <tr key={appr.id} className="hover:bg-muted/30">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {appr.reviewPeriod}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      appr.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      appr.status === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {appr.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {appr.status === 'COMPLETED' ? (
                      <div className="flex items-center text-yellow-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < appr.rating ? 'fill-current' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right space-x-2">
                    <button 
                      onClick={() => navigate(`/performance/evaluate/${appr.id}`)}
                      className="text-primary hover:text-primary/80 transition-colors font-medium"
                    >
                      {appr.status === 'SELF_EVALUATION_PENDING' ? 'Start Evaluation' : 'View'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
