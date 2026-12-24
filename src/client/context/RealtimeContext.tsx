import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';

interface RealtimeContextType {
  isConnected: boolean;
  lastEventTime: Date | null;
}

const RealtimeContext = createContext<RealtimeContextType>({
  isConnected: false,
  lastEventTime: null
});

export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [lastEventTime, setLastEventTime] = useState<Date | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
    if (!token || !user) {
      setIsConnected(false);
      return;
    }

    const apiUrl = import.meta.env.VITE_API_URL || '/api/v1';
    const sseUrl = `${apiUrl}/realtime/stream?token=${encodeURIComponent(token)}`;

    let eventSource: EventSource | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;

    const connectSSE = () => {
      try {
        eventSource = new EventSource(sseUrl, { withCredentials: true });

        eventSource.onopen = () => {
          setIsConnected(true);
          setLastEventTime(new Date());
          console.log('🟢 [Realtime] Live Event Stream Connected');
        };

        // 1. Subscription Updated Event
        eventSource.addEventListener('subscription:updated', (e: MessageEvent) => {
          try {
            const data = JSON.parse(e.data);
            console.log('⚡ [Realtime] Subscription Updated:', data);
            setLastEventTime(new Date());

            // Instantly invalidate queries so Company Settings & Billing update with 0 latency
            queryClient.invalidateQueries({ queryKey: ['saas-subscription'] });
            queryClient.invalidateQueries({ queryKey: ['companySettings'] });
            queryClient.invalidateQueries({ queryKey: ['saas-plans'] });
          } catch (err) {
            console.error('Failed to parse subscription:updated event', err);
          }
        });

        // 2. Workspace Suspended Event
        eventSource.addEventListener('workspace:suspended', (e: MessageEvent) => {
          try {
            const data = JSON.parse(e.data);
            console.warn('🚨 [Realtime] WORKSPACE SUSPENDED BY PLATFORM ADMIN:', data);
            setLastEventTime(new Date());

            window.dispatchEvent(new CustomEvent('workspace:suspended', { detail: data }));
            queryClient.invalidateQueries({ queryKey: ['saas-subscription'] });
            queryClient.invalidateQueries({ queryKey: ['companySettings'] });
          } catch (err) {
            console.error('Failed to parse workspace:suspended event', err);
          }
        });

        // 3. Super Admin Tenant List Updated Event
        eventSource.addEventListener('tenants:updated', (e: MessageEvent) => {
          try {
            const data = JSON.parse(e.data);
            console.log('⚡ [Realtime] Tenants Updated:', data);
            setLastEventTime(new Date());

            queryClient.invalidateQueries({ queryKey: ['saas-admin-tenants'] });
            queryClient.invalidateQueries({ queryKey: ['saas-admin-metrics'] });
          } catch (err) {
            console.error('Failed to parse tenants:updated event', err);
          }
        });

        // 4. Leaves Updated Event
        eventSource.addEventListener('leaves:updated', (e: MessageEvent) => {
          try {
            console.log('⚡ [Realtime] Leaves Data Updated');
            setLastEventTime(new Date());
            queryClient.invalidateQueries({ queryKey: ['leaves'] });
            queryClient.invalidateQueries({ queryKey: ['pendingLeaves'] });
            queryClient.invalidateQueries({ queryKey: ['leaveBalances'] });
          } catch (err) {
            console.error('Failed to handle leaves:updated event', err);
          }
        });

        // 5. General Data Changed
        eventSource.addEventListener('data:changed', (e: MessageEvent) => {
          try {
            const data = JSON.parse(e.data);
            setLastEventTime(new Date());
            if (data.entity) {
              queryClient.invalidateQueries({ queryKey: [data.entity] });
            }
          } catch (err) {
            console.error('Failed to handle data:changed event', err);
          }
        });

        eventSource.onerror = (err) => {
          console.warn('⚠️ [Realtime] Stream connection interrupted. Reconnecting in 5s...', err);
          setIsConnected(false);
          eventSource?.close();

          reconnectTimeout = setTimeout(() => {
            connectSSE();
          }, 5000);
        };
      } catch (err) {
        console.error('Error initiating SSE connection:', err);
      }
    };

    connectSSE();

    return () => {
      if (eventSource) eventSource.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      setIsConnected(false);
    };
  }, [user, queryClient]);

  return (
    <RealtimeContext.Provider value={{ isConnected, lastEventTime }}>
      {children}
    </RealtimeContext.Provider>
  );
};

export const useRealtime = () => useContext(RealtimeContext);
