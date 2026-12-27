import { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div role="status" className="sticky top-0 z-50 flex items-center justify-center gap-2.5 bg-wait px-4 py-2.5 text-sm font-medium text-wait-foreground print:hidden">
      <WifiOff className="h-4 w-4 shrink-0" />
      You are offline. You can still see what you opened before.
    </div>
  );
}
