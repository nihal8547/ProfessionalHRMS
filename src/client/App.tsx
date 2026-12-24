import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { RealtimeProvider } from '@/context/RealtimeContext';
import { AppRoutes } from '@/routes/AppRoutes';
import { ToastProvider } from '@/components/ui/ToastProvider';

import { ThemeProvider } from '@/context/ThemeContext';

// Handle dynamic import / chunk load failures automatically when a new version is deployed
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    console.warn('[PWA/Vite] New deployment detected, reloading bundle...');
    event.preventDefault();
    window.location.reload();
  });

  window.addEventListener('error', (e) => {
    if (e.message && (e.message.includes('dynamically imported module') || e.message.includes('Loading chunk'))) {
      const reloaded = sessionStorage.getItem('hrms_chunk_reload');
      if (!reloaded) {
        sessionStorage.setItem('hrms_chunk_reload', '1');
        window.location.reload();
      }
    }
  });
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // Do not retry on 401 or 403 or 404
        const status = error?.response?.status;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: true, // ✅ Immediately update data when user switches back to browser tab
      staleTime: 5000,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="hrms-theme">
        <BrowserRouter>
          <AuthProvider>
            <RealtimeProvider>
              <ToastProvider>
                <AppRoutes />
              </ToastProvider>
            </RealtimeProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
