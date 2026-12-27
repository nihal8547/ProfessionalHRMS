import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui';
import { SupportContacts } from './SupportContacts';
import { useAuth } from '@/context/AuthContext';

export const SuspendedWorkspaceModal: React.FC = () => {
  const { logout } = useAuth();
  const [isSuspended, setIsSuspended] = useState(false);

  useEffect(() => {
    const handleSuspended = () => {
      setIsSuspended(true);
    };

    window.addEventListener('workspace:suspended', handleSuspended);
    return () => window.removeEventListener('workspace:suspended', handleSuspended);
  }, []);

  if (!isSuspended) return null;

  return (
    <div role="alertdialog" aria-modal="true" aria-label="Workspace paused" className="fixed inset-0 z-[9999] overflow-y-auto">
      <AuthLayout
        headline="Your data is safe"
        text="Nothing has been deleted. Everything comes back when the workspace is turned on again."
        title="This workspace is paused"
        description="Your company account needs attention before you can go on. Call or write to us and we will turn it on again."
      >
        <SupportContacts message="Please turn our Alfa HRMS workspace on again" />
        <Button size="lg" className="mt-6 w-full" onClick={() => window.location.reload()}><RefreshCw className="h-4 w-4" />Check again</Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={logout}>Sign out</Button>
      </AuthLayout>
    </div>
  );
};
