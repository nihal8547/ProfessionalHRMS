import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ApiError, get } from './api';
import type { Approval, Day, Head, Home, News, Papers, Payslip, Request, Review, Summary } from './types';

export const queries = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500)
    }
  }
});

/** What HR changes in the HRMS shows here within half a minute on the open page, and at once when a page is opened again. */
const LIVE = 30_000;

function useLive<T>(key: unknown[], path: string, { live = true, enabled = true } = {}) {
  const query = useQuery({ queryKey: key, queryFn: () => get<T>(path), refetchInterval: live ? LIVE : false, enabled });
  const { refetch } = query;
  const first = useRef(true);
  useFocusEffect(useCallback(() => {
    if (first.current) first.current = false;
    else if (enabled) refetch();
  }, [refetch, enabled]));
  return query;
}

export const useHome = () => useLive<Home>(['home'], '/app/home');
export const useMe = () => useLive<Summary>(['me'], '/app/me');
export const useDays = (from: string, to: string, enabled = true) => useLive<Day[]>(['days', from, to], `/app/days?from=${from}&to=${to}`, { enabled });
export const useRequests = () => useLive<Request[]>(['requests'], '/app/requests');
export const useNews = () => useLive<News[]>(['news'], '/app/news');
export const usePayslips = () => useLive<Payslip[]>(['payslips'], '/app/payslips');
export const usePapers = () => useLive<Papers>(['papers'], '/app/papers');
export const useReviews = () => useLive<Review[]>(['reviews'], '/app/reviews');
export const useApprovals = () => useLive<Approval[]>(['approvals'], '/approvals/pending');
export const getMe = () => queries.fetchQuery({ queryKey: ['me'], queryFn: () => get<Summary>('/app/me'), staleTime: 60_000 });
export const getHead = () => queries.fetchQuery({ queryKey: ['head'], queryFn: () => get<Head>('/app/paper-head'), staleTime: 10 * 60_000 });

/** Sends something, then loads every page's data again, because one change can show in many places. */
export function useSend<V, R = unknown>(work: (value: V) => Promise<R>, done?: (result: R, value: V) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: work,
    onSuccess: (result, value) => {
      client.invalidateQueries();
      done?.(result, value);
    },
    onError: (error) => {
      // Somebody else changed it first, so what is on the screen is old.
      if (error instanceof ApiError && [404, 409].includes(error.status)) client.invalidateQueries();
    }
  });
}
