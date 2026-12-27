import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

/**
 * The signed-in person's own reviews. The API returns every review in the
 * company, so the list is narrowed to this person here.
 */
export function useMyAppraisals() {
  const { data: metrics } = useQuery({
    queryKey: ['ess-dashboard'],
    queryFn: async () => {
      const res = await api.get('/ess/dashboard');
      return res.data.data;
    }
  });
  const myId = metrics?.profile?.id;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-appraisals', myId],
    enabled: !!myId,
    queryFn: async () => {
      const res = await api.get('/performance/appraisals');
      return (res.data.data as any[]).filter((a) => a.employeeId === myId);
    }
  });

  return { appraisals: data ?? [], isLoading: isLoading || !myId, isError, refetch };
}
