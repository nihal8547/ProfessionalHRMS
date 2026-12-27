import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Dialog, KeyValues } from '@/components/ui';
import { SupportContacts } from './SupportContacts';

interface UpgradeDetails {
  message?: string;
  requiredModule?: string;
  currentPlan?: string;
  upgradeUrl?: string;
}

const MODULE_NAMES: Record<string, string> = {
  WPS: 'the WPS bank file',
  PAYROLL: 'payroll',
  LOANS: 'loans',
  EXPENSES: 'expense claims',
  DEVICES: 'punch devices',
  LETTERS: 'letters',
  GRATUITY: 'final settlement',
  RECRUITMENT: 'hiring',
  PERFORMANCE: 'reviews'
};

export default function PlanUpgradeModal() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [details, setDetails] = useState<UpgradeDetails>({});

  useEffect(() => {
    const handleUpgradeRequired = (e: CustomEvent<UpgradeDetails>) => {
      setDetails(e.detail || {});
      setIsOpen(true);
    };

    window.addEventListener('plan:upgrade_required' as any, handleUpgradeRequired);
    return () => {
      window.removeEventListener('plan:upgrade_required' as any, handleUpgradeRequired);
    };
  }, []);

  if (!isOpen) return null;

  const code = (details.requiredModule || '').toUpperCase();
  const name = MODULE_NAMES[code] || (details.requiredModule ? details.requiredModule.toLowerCase().replace(/_/g, ' ') : 'this page');

  return (
    <Dialog
      onClose={() => setIsOpen(false)}
      title={`Your plan does not include ${name}`}
      description={details.currentPlan ? `You are on ${details.currentPlan.charAt(0)}${details.currentPlan.slice(1).toLowerCase()} now.` : 'A bigger plan opens it at once.'}
      footer={
        <>
          <Button variant="ghost" onClick={() => setIsOpen(false)}>Not now</Button>
          <Button
            onClick={() => {
              setIsOpen(false);
              navigate('/settings/billing');
            }}
          >
            See plans
          </Button>
        </>
      }
    >
      <KeyValues
        items={[
          ['WPS bank file', 'One click, for Qatar banks'],
          ['Final settlement', 'Worked out for you'],
          ['Letters and NOCs', 'English and Arabic'],
          ['Punch devices', 'ZKTeco and Hikvision']
        ]}
      />
      <p className="mb-1 mt-6 text-sm font-medium">Ask us first</p>
      <SupportContacts message="I would like to upgrade my Alfa HRMS plan" />
    </Dialog>
  );
}
